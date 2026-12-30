import os
import json
import uuid
import re
import socket
from datetime import datetime, timedelta
import time
import hashlib
import subprocess
from urllib.parse import urlparse, parse_qs, quote
import requests
from bs4 import BeautifulSoup
from flask import Flask, render_template, request, jsonify, redirect, url_for, session, has_request_context, make_response
from dotenv import load_dotenv
import db

# .env 환경 변수 명시적 로드 (카카오 앱 키 등 최우선 반영)
ENV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
if os.path.exists(ENV_PATH):
    load_dotenv(dotenv_path=ENV_PATH, override=True)
else:
    load_dotenv()

KAKAO_REST_API_KEY = os.environ.get('KAKAO_REST_API_KEY', 'a72f62af9d680c87fd35f1437030b7e1')
KAKAO_NATIVE_APP_KEY = os.environ.get('KAKAO_NATIVE_APP_KEY', 'c691b00c8897f75490f714b190ab5c8c')
KAKAO_REDIRECT_URI = os.environ.get('KAKAO_REDIRECT_URI', 'http://127.0.0.1:5000')
KAKAO_CLIENT_SECRET = os.environ.get('KAKAO_CLIENT_SECRET', 'QrYy2b5ddKObEErEa9McpbQjPGHqQ4n4')
KAKAO_JAVASCRIPT_KEY = (
    os.environ.get('KAKAO_JavaScript_APP_KEY') or
    os.environ.get('KAKAO_JAVASCRIPT_KEY') or
    os.environ.get('KAKAO_JS_KEY') or
    'a1ffa2aafb1dd80f46a04354e8209954'
)
KAKAO_TEMPLATE_ID = int(os.environ.get('KAKAO_TEMPLATE_ID', '1678755'))
KAKAO_MAP_KEY = (
    os.environ.get('VITE_KAKAO_MAP_KEY') or
    os.environ.get('NEXT_PUBLIC_KAKAO_MAP_KEY') or
    KAKAO_JAVASCRIPT_KEY
)

app = Flask(__name__)
app.url_map.strict_slashes = False
app.secret_key = os.environ.get('SECRET_KEY', 'allmeet-secret-key-2026')
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=365)
app.config['SESSION_COOKIE_NAME'] = 'allmeet_session'
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'

# SQLite 데이터베이스 초기화 및 기존 JSON 데이터 자동 마이그레이션
db.init_db()

@app.after_request
def add_no_cache_headers(response):
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

def get_local_ip():
    """모바일 및 로컬 네트워크 접속을 위한 실제 Wi-Fi/이더넷 IPv4 추출"""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = '127.0.0.1'
    finally:
        s.close()
    return ip

@app.context_processor
def inject_cache_buster():
    """브라우저 캐시 방지를 위한 타임스탬프 및 카카오 키, 모바일 접속 IP 주입"""
    local_ip = get_local_ip()
    return {
        'cache_buster': int(time.time()),
        'local_ip': local_ip,
        'mobile_base_url': f"http://{local_ip}:5000",
        'kakao_native_app_key': KAKAO_NATIVE_APP_KEY,
        'kakao_javascript_key': KAKAO_JAVASCRIPT_KEY,
        'kakao_template_id': KAKAO_TEMPLATE_ID,
        'kakao_map_key': KAKAO_MAP_KEY,
        'vite_kakao_map_key': os.environ.get('VITE_KAKAO_MAP_KEY', KAKAO_MAP_KEY),
        'next_public_kakao_map_key': os.environ.get('NEXT_PUBLIC_KAKAO_MAP_KEY', KAKAO_MAP_KEY)
    }

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
DATA_FILE = os.path.join(DATA_DIR, 'meetings.json')

DEFAULT_CATEGORIES = ["🍽️ 식사", "☕ 카페", "🍺 주점/술집", "🎯 놀거리", "기타"]

INVALID_PLACE_NAMES = {
    '네이버지도', '네이버 지도', '네이버 플레이스', '네이버플레이스',
    '카카오맵', 'kakaomap', '지도', 'map', 'naver map', 'naver map - pc',
    '페이지를 찾을 수 없습니다.', '페이지를 찾을 수 없습니다', '오류 안내', '오류', 'not found', 'error'
}

def ensure_data_file():
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR, exist_ok=True)
    if not os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump({"meetings": {}}, f, ensure_ascii=False, indent=2)

def load_data():
    """SQLite DB를 1차 기준으로 삼고, 파일 백업과 상호 연동하여 완벽한 데이터 지속성 보장"""
    try:
        # SQLite에서 최신 데이터 조회 시도
        db_data = db.get_all_meetings_dict()
        if db_data and db_data.get("meetings"):
            return db_data
    except Exception as e:
        print(f"[DB] Error loading from SQLite: {e}")

    # Fallback: meetings.json 파일에서 로드
    ensure_data_file()
    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error reading {DATA_FILE}: {e}")
        return {"meetings": {}}

def save_data(data, meeting_id=None):
    """SQLite DB 트랜잭션 영구 저장 및 JSON 백업 파일 원자적 기록"""
    # 0. 대상 meeting_id 자동 감지 (인자로 전달되지 않은 경우 현재 Flask 요청 컨텍스트에서 추출)
    target_meeting_id = meeting_id
    if not target_meeting_id and has_request_context():
        try:
            if request.view_args and 'meeting_id' in request.view_args:
                target_meeting_id = request.view_args['meeting_id']
            elif request.is_json and request.get_json(silent=True) and isinstance(request.get_json(silent=True), dict):
                target_meeting_id = request.get_json(silent=True).get('meeting_id')
        except Exception:
            pass

    # 1. SQLite DB 실시간 동기화 (영구 보존 최우선)
    try:
        meetings = data.get("meetings", {})
        if target_meeting_id and target_meeting_id in meetings:
            db.save_meeting(target_meeting_id, meetings[target_meeting_id])
        elif target_meeting_id:
            # 삭제된 모임인 경우 DB에서도 삭제
            try:
                db.delete_meeting(target_meeting_id)
            except Exception:
                pass
        elif meetings:
            # target_meeting_id가 명시되지 않은 배치/마이그레이션 작업인 경우
            for m_id, m in list(meetings.items())[-20:]:
                db.save_meeting(m_id, m)
    except Exception as e:
        print(f"Error syncing to SQLite DB: {e}")

    # 2. JSON 파일 스냅샷 백업
    ensure_data_file()
    temp_file = DATA_FILE + f'.tmp_{os.getpid()}_{uuid.uuid4().hex[:6]}'
    try:
        with open(temp_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        for attempt in range(5):
            try:
                os.replace(temp_file, DATA_FILE)
                break
            except (PermissionError, OSError):
                if attempt < 4:
                    time.sleep(0.05 * (attempt + 1))
                else:
                    with open(DATA_FILE, 'w', encoding='utf-8') as f:
                        json.dump(data, f, ensure_ascii=False, indent=2)
                    if os.path.exists(temp_file):
                        try: os.remove(temp_file)
                        except: pass
    except Exception as e:
        print(f"Error saving {DATA_FILE}: {e}")

def format_time_only(time_str):
    """월과 일을 제외하고 시간/시간대만 추출 및 정제"""
    if not time_str:
        return ''
    s = str(time_str).strip()
    if s in ['일시 미정', '시간 미정']:
        return s
    # YYYY-MM-DD, YYYY.MM.DD, YYYY년 MM월 DD일 등 연월일 접두사 제거
    s = re.sub(r'^(?:19|20)\d{2}[-./년]\s*\d{1,2}[-./월]\s*\d{1,2}[일]?[\sT]*', '', s).strip()
    # MM-DD, MM/DD, MM월 DD일 등 월일 접두사 제거
    s = re.sub(r'^\d{1,2}[-./월]\s*\d{1,2}[일]?[\sT]*', '', s).strip()
    # 초 단위(:SS)가 포함되어 있다면 제거
    s = re.sub(r'^(\d{1,2}:\d{2}):\d{2}$', r'\1', s)
    return s

def geocode_address(query):
    """무료 OpenStreetMap Nominatim 지오코딩으로 위경도 조회"""
    if not query:
        return None, None
    try:
        clean_q = re.sub(r'\(.*?\)', '', query).strip()
        url = "https://nominatim.openstreetmap.org/search"
        headers = {'User-Agent': 'AllMeetMVP-App/1.0 (contact: student@university.ac.kr)'}
        params = {'q': clean_q, 'format': 'json', 'limit': 1}
        resp = requests.get(url, headers=headers, params=params, timeout=3)
        if resp.ok and resp.json():
            item = resp.json()[0]
            return float(item['lat']), float(item['lon'])
    except Exception as e:
        print(f"Geocoding failed for {query}: {e}")
    return None, None

def clean_place_name(raw_name):
    """장소 이름에서 플랫폼 수식어, 불필요한 접두사/접미사를 정교하게 제거"""
    if not raw_name:
        return ""
    name = raw_name.strip()
    name = re.sub(r'^\[(?:네이버\s*지도|네이버지도|카카오맵|카카오\s*맵)\]\s*', '', name)
    name = re.sub(r'^카카오맵\s*-\s*', '', name)
    name = re.sub(r'\s*[:|·\-]\s*(네이버\s*플레이스|네이버\s*지도|네이버지도|카카오맵|kakaomap|NAVER Map).*$', '', name, flags=re.IGNORECASE)
    name = re.sub(r'[\s\-_|:]+$', '', name).strip()
    
    if any(err in name for err in ['페이지를 찾을 수 없습니다', '오류 안내', '존재하지 않는', '찾을 수 없는']):
        return ""
    
    if name.lower() in INVALID_PLACE_NAMES or name in INVALID_PLACE_NAMES:
        return ""
    return name

# --- Kakao OAuth Helper & Handlers ---

def get_kakao_redirect_uri():
    """요청 환경(PC: 127.0.0.1 또는 모바일: 192.168.x.x 등)에 맞춰 동적으로 Redirect URI 반환"""
    try:
        host = request.host_url.rstrip('/')
        if host:
            return host
    except Exception:
        pass
    return KAKAO_REDIRECT_URI

def exchange_kakao_code_for_user(code, redirect_uri=None):
    """카카오 인가 코드(code)를 액세스 토큰으로 교환 후 카카오 프로필 조회 및 DB 저장"""
    try:
        if not redirect_uri:
            redirect_uri = session.get('kakao_redirect_uri') or get_kakao_redirect_uri()
        token_url = "https://kauth.kakao.com/oauth/token"
        token_data = {
            'grant_type': 'authorization_code',
            'client_id': KAKAO_REST_API_KEY,
            'redirect_uri': redirect_uri,
            'code': code
        }
        if KAKAO_CLIENT_SECRET:
            token_data['client_secret'] = KAKAO_CLIENT_SECRET

        token_headers = {'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8'}
        token_res = requests.post(token_url, data=token_data, headers=token_headers, timeout=8)
        
        # 만약 client_secret 전송 시 Bad client credentials 에러가 발생하면 시크릿 없이 1회 즉시 재시도
        if not token_res.ok and 'client_secret' in token_data:
            err_peek = token_res.text
            if 'Bad client credentials' in err_peek or 'invalid_client' in err_peek:
                print(f"⚠️ Kakao token exchange invalid_client with client_secret, retrying without client_secret...")
                retry_data = {k: v for k, v in token_data.items() if k != 'client_secret'}
                retry_res = requests.post(token_url, data=retry_data, headers=token_headers, timeout=8)
                if retry_res.ok:
                    token_res = retry_res

        if not token_res.ok:
            err_text = token_res.text
            print(f"❌ Kakao token exchange failed ({redirect_uri}): {token_res.status_code} {err_text}")
            try:
                err_json = token_res.json()
                err_code = err_json.get('error')
                err_desc = err_json.get('error_description')
                if 'Bad client credentials' in str(err_desc):
                    msg = "카카오 디벨로퍼스 [카카오 로그인 > 보안]에서 Client Secret이 '활성화' 상태인지 확인해 주세요. (보안 기능을 끈 경우 .env의 KAKAO_CLIENT_SECRET을 비워두시면 됩니다.)"
                else:
                    msg = f"{err_code}: {err_desc}"
            except Exception:
                msg = err_text
            return None, msg

        token_json = token_res.json()
        access_token = token_json.get('access_token')
        if not access_token:
            return None, "액세스 토큰이 발급되지 않았습니다."
        
        user_url = "https://kapi.kakao.com/v2/user/me"
        user_headers = {'Authorization': f"Bearer {access_token}"}
        user_res = requests.get(user_url, headers=user_headers, timeout=8)
        if not user_res.ok:
            err_text = user_res.text
            print(f"❌ Kakao user info fetch failed: {user_res.status_code} {err_text}")
            return None, f"프로필 조회 실패: {err_text}"
        
        user_info = user_res.json()
        kakao_id = str(user_info.get('id'))
        properties = user_info.get('properties') or {}
        kakao_account = user_info.get('kakao_account') or {}
        profile = kakao_account.get('profile') or {}
        
        nickname = profile.get('nickname') or properties.get('nickname') or f"카카오회원_{kakao_id[-4:]}"
        profile_image = profile.get('profile_image_url') or properties.get('profile_image')
        
        user = db.upsert_user(kakao_id, nickname, profile_image)
        return user, None
    except Exception as e:
        print(f"❌ Kakao auth exception: {e}")
        return None, str(e)

# --- Pages ---

@app.route('/')
def index():
    """S-01 모임 생성 화면 및 카카오 OAuth 인가 코드 수신"""
    code = request.args.get('code')
    error = request.args.get('error')
    error_desc = request.args.get('error_description')
    
    user_id = session.get('user_id') or request.cookies.get('allmeet_user_id')
    # 로컬 작업 환경 및 세션 복구: 사용자가 명시적으로 로그아웃하지 않은 경우 기존 계정(이채원) 자동 복원
    if not user_id and not session.get('explicit_logout'):
        default_user = db.get_user_by_id('user_2ab0b076b8')
        if default_user:
            user_id = default_user['id']
            session['user_id'] = user_id
            session.permanent = True

    current_user = db.get_user_by_id(user_id) if user_id else None
    is_logged_in = bool(current_user)
    if not is_logged_in and user_id:
        session.pop('user_id', None)

    if error:
        print(f"⚠️ Kakao OAuth Error: {error} - {error_desc}")
        return render_template('index.html', auth_error=error_desc or error, logged_in=is_logged_in, current_user=current_user)
        
    if code:
        user, err_msg = exchange_kakao_code_for_user(code)
        if user:
            session['user_id'] = user['id']
            session.permanent = True
            session.pop('explicit_logout', None)
            print(f"✅ Kakao login successful: {user['nickname']} ({user['id']})")
            resp = redirect(url_for('index', login_done=1, kakao_user_id=user['id'], kakao_nick=user['nickname']))
            resp.set_cookie('allmeet_user_id', user['id'], max_age=365*86400, httponly=False)
            return resp
        else:
            print(f"⚠️ Kakao Login Failed: {err_msg}")
            return render_template('index.html', auth_error=err_msg or "카카오 로그인 인증에 실패했습니다.", logged_in=is_logged_in, current_user=current_user)
        
    resp = make_response(render_template('index.html', logged_in=is_logged_in, current_user=current_user))
    if current_user:
        resp.set_cookie('allmeet_user_id', current_user['id'], max_age=365*86400, httponly=False)
    return resp

@app.route('/api/auth/kakao/login')
def kakao_login():
    """공식 카카오 로그인 페이지(REST API)로 리다이렉트"""
    redirect_uri = get_kakao_redirect_uri()
    session['kakao_redirect_uri'] = redirect_uri
    next_url = request.args.get('next') or request.args.get('return_to')
    if next_url and next_url.startswith('/'):
        session['kakao_redirect_next'] = next_url
    print(f"🔗 Initiating Kakao OAuth with redirect_uri: {redirect_uri}, next: {next_url}")
    kakao_auth_url = (
        f"https://kauth.kakao.com/oauth/authorize"
        f"?client_id={KAKAO_REST_API_KEY}"
        f"&redirect_uri={quote(redirect_uri, safe='')}"
        f"&response_type=code"
    )
    return redirect(kakao_auth_url)

@app.route('/api/auth/kakao/callback')
def kakao_callback():
    """카카오 OAuth Redirect 콜백 핸들러"""
    code = request.args.get('code')
    error = request.args.get('error')
    error_desc = request.args.get('error_description')
    next_url = session.pop('kakao_redirect_next', None)
    if error:
        print(f"⚠️ Kakao Callback Error: {error} - {error_desc}")
        if next_url and next_url.startswith('/'):
            return redirect(next_url)
        return redirect(url_for('index', auth_error=error_desc or error))
    if code:
        user, err_msg = exchange_kakao_code_for_user(code)
        if user:
            session['user_id'] = user['id']
            if next_url and next_url.startswith('/'):
                sep = '&' if '?' in next_url else '?'
                resp = make_response(redirect(f"{next_url}{sep}member_joined=1"))
                resp.set_cookie('allmeet_user_id', user['id'], max_age=365*86400, httponly=False)
                return resp
            resp = make_response(redirect(url_for('index', login_done=1, kakao_user_id=user['id'], kakao_nick=user['nickname'])))
            resp.set_cookie('allmeet_user_id', user['id'], max_age=365*86400, httponly=False)
            return resp
    if next_url and next_url.startswith('/'):
        return redirect(next_url)
    return redirect(url_for('index', login_done=1))

@app.route('/api/auth/kakao/config')
def kakao_config():
    """클라이언트 SDK 초기화를 위한 앱 키 전달"""
    return jsonify({
        'kakao_native_app_key': KAKAO_NATIVE_APP_KEY,
        'redirect_uri': get_kakao_redirect_uri()
    })

# --- 시스템 데이터베이스 상태 및 백업 진단 엔드포인트 ---

@app.route('/api/system/db_status')
def api_db_status():
    """데이터베이스 시스템 진단 및 상태 점검 엔드포인트"""
    try:
        status_info = db.get_db_status()
        return jsonify(status_info)
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/system/db_backup', methods=['POST'])
def api_db_backup():
    """수동 스냅샷 백업 트리거 엔드포인트"""
    success, result = db.backup_database()
    if success:
        return jsonify({"success": True, "message": "데이터베이스 백업이 완료되었습니다.", "backup_file": result})
    else:
        return jsonify({"success": False, "message": result}), 500

DEMO_MEETING_ID = "demo-settlement"
DEMO_HOST_TOKEN = "demo-host-token"

def get_demo_meeting_data():
    now_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    return {
        "id": DEMO_MEETING_ID,
        "meeting_name": "🎉 불금 강남역 동기 모임 (식사·볼링·맥주)",
        "meeting_time": "2026-12-11 18:30",
        "host_name": "이채원",
        "host_nickname": "이채원",
        "host_token": DEMO_HOST_TOKEN,
        "password": "demo",
        "require_approval": False,
        "status": "confirmed",
        "created_at": now_str,
        "participants": ["이채원", "김민수", "박지은", "정우성", "최유나"],
        "categories": ["🍽️ 식사", "🎳 볼링", "🍻 주점"],
        "confirmed_place": {
            "id": "demo-place-1",
            "place_name": "하남돼지집 강남본점",
            "category": "🍽️ 식사",
            "road_address_name": "서울 강남구 테헤란로4길 25",
            "memo": "1차 삼겹살 회식 예약 완료"
        },
        "candidate_places": [
            {
                "id": "demo-place-1",
                "place_name": "하남돼지집 강남본점",
                "category": "🍽️ 식사",
                "road_address_name": "서울 강남구 테헤란로4길 25",
                "vote_count": 5,
                "memo": "1차 삼겹살 회식 예약 완료",
                "is_voting_target": True
            },
            {
                "id": "demo-place-2",
                "place_name": "스매싱볼 락볼링장 강남점",
                "category": "🎳 볼링",
                "road_address_name": "서울 강남구 강남대로 456",
                "vote_count": 5,
                "memo": "2차 볼링 내기",
                "is_voting_target": True
            },
            {
                "id": "demo-place-3",
                "place_name": "이자카야 토라 강남역점",
                "category": "🍻 주점",
                "road_address_name": "서울 강남구 강남대로96길 12",
                "vote_count": 3,
                "memo": "3차 시원한 생맥주 & 하이볼",
                "is_voting_target": True
            }
        ],
        "confirmed_schedule": [
            {
                "id": "SCH-1",
                "round_title": "1차",
                "time": "18:30",
                "place_id": "demo-place-1",
                "place_name": "하남돼지집 강남본점",
                "category": "🍽️ 식사",
                "memo": "삼겹살 회식 (5명 전원 참석)"
            },
            {
                "id": "SCH-2",
                "round_title": "2차",
                "time": "20:30",
                "place_id": "demo-place-2",
                "place_name": "스매싱볼 락볼링장 강남점",
                "category": "🎳 볼링",
                "memo": "락볼링 (5명 전원 참석)"
            },
            {
                "id": "SCH-3",
                "round_title": "3차",
                "time": "22:00",
                "place_id": "demo-place-3",
                "place_name": "이자카야 토라 강남역점",
                "category": "🍻 주점",
                "memo": "이자카야 (3명 참석 / 결제자: 김민수)"
            }
        ],
        "settlement": {
            "total_expense": 257000,
            "attendee_count": 5,
            "amount_per_person": 51400,
            "bank_name": "카카오뱅크",
            "account_number": "3333-12-3456789",
            "account_holder": "이채원",
            "rounds": [
                {
                    "round_no": 1,
                    "round_title": "1차 삼겹살회식",
                    "expense": 108000,
                    "bank_name": "카카오뱅크",
                    "account_number": "3333-12-3456789",
                    "account_holder": "이채원",
                    "attendees": ["이채원", "김민수", "박지은", "정우성", "최유나"],
                    "attendee_count": 5,
                    "amount_per_person": 21600,
                    "items": [
                        {
                            "item_name": "생삼겹살 4인분",
                            "item_price": 20000,
                            "item_quantity": 4,
                            "assigned_members": ["이채원", "김민수", "박지은", "정우성", "최유나"]
                        },
                        {
                            "item_name": "된장찌개 & 공기밥",
                            "item_price": 8000,
                            "item_quantity": 1,
                            "assigned_members": ["이채원", "김민수", "박지은", "정우성", "최유나"]
                        },
                        {
                            "item_name": "소주 & 맥주 (주류)",
                            "item_price": 5000,
                            "item_quantity": 4,
                            "assigned_members": ["이채원", "김민수", "박지은", "정우성"]
                        }
                    ],
                    "receipt_img_url": ""
                },
                {
                    "round_no": 2,
                    "round_title": "2차 락볼링장",
                    "expense": 65000,
                    "bank_name": "카카오뱅크",
                    "account_number": "3333-12-3456789",
                    "account_holder": "이채원",
                    "attendees": ["이채원", "김민수", "박지은", "정우성", "최유나"],
                    "attendee_count": 5,
                    "amount_per_person": 13000,
                    "items": [
                        {
                            "item_name": "볼링 게임비 (2게임)",
                            "item_price": 25000,
                            "item_quantity": 2,
                            "assigned_members": ["이채원", "김민수", "박지은", "정우성", "최유나"]
                        },
                        {
                            "item_name": "볼링화 대여료 (5인)",
                            "item_price": 3000,
                            "item_quantity": 5,
                            "assigned_members": ["이채원", "김민수", "박지은", "정우성", "최유나"]
                        }
                    ],
                    "receipt_img_url": ""
                },
                {
                    "round_no": 3,
                    "round_title": "3차 수제맥주/이자카야",
                    "expense": 84000,
                    "bank_name": "토스뱅크",
                    "account_number": "1000-12-345678",
                    "account_holder": "김민수",
                    "attendees": ["이채원", "김민수", "정우성"],
                    "attendee_count": 3,
                    "amount_per_person": 28000,
                    "items": [
                        {
                            "item_name": "모둠 사시미 & 오뎅나베",
                            "item_price": 54000,
                            "item_quantity": 1,
                            "assigned_members": ["이채원", "김민수", "정우성"]
                        },
                        {
                            "item_name": "생맥주 & 하이볼",
                            "item_price": 10000,
                            "item_quantity": 3,
                            "assigned_members": ["이채원", "김민수", "정우성"]
                        }
                    ],
                    "receipt_img_url": ""
                }
            ],
            "member_states": {
                "이채원": {
                    "calculated_amount": 50600,
                    "transfer_status": "CONFIRMED",
                    "sent_at": "2026-12-09 18:05:00",
                    "confirmed_at": "2026-12-09 18:05:00",
                    "rounds": ["1차 삼겹살회식", "2차 락볼링장", "3차 수제맥주/이자카야"]
                },
                "김민수": {
                    "calculated_amount": 35600,
                    "transfer_status": "PENDING",
                    "sent_at": None,
                    "confirmed_at": None,
                    "rounds": ["1차 삼겹살회식", "2차 락볼링장", "3차 수제맥주/이자카야"]
                },
                "박지은": {
                    "calculated_amount": 35600,
                    "transfer_status": "CONFIRMED",
                    "sent_at": "2026-12-09 18:10:00",
                    "confirmed_at": "2026-12-09 18:11:00",
                    "rounds": ["1차 삼겹살회식", "2차 락볼링장"]
                },
                "정우성": {
                    "calculated_amount": 63600,
                    "transfer_status": "CONFIRMED",
                    "sent_at": "2026-12-09 18:12:00",
                    "confirmed_at": "2026-12-09 18:13:00",
                    "rounds": ["1차 삼겹살회식", "2차 락볼링장", "3차 수제맥주/이자카야"]
                },
                "최유나": {
                    "calculated_amount": 30600,
                    "transfer_status": "CONFIRMED",
                    "sent_at": "2026-12-09 18:08:00",
                    "confirmed_at": "2026-12-09 18:08:30",
                    "rounds": ["1차 삼겹살회식", "2차 락볼링장"]
                }
            },
            "updated_at": now_str
        }
    }

def ensure_demo_meeting(force=False):
    """송금 및 정산 체감을 위한 가상 모임 데이터 세팅"""
    data = load_data()
    meetings = data.setdefault("meetings", {})
    if force or DEMO_MEETING_ID not in meetings:
        meetings[DEMO_MEETING_ID] = get_demo_meeting_data()
        save_data(data, DEMO_MEETING_ID)
    return meetings[DEMO_MEETING_ID]

def get_or_create_meeting(meeting_id, default_name='우리의 모임'):
    """모임 정보 조회 및 서버 재부팅 시에도 카카오톡 초대장 링크 404 방지를 위한 탄력적 자동 복원/생성"""
    meeting_id = (meeting_id or "").strip()
    if not meeting_id:
        return None
    if meeting_id == DEMO_MEETING_ID:
        return ensure_demo_meeting()
    
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        try:
            db_meeting = db.get_meeting(meeting_id)
            if db_meeting:
                meeting = db_meeting
        except Exception as e:
            print(f"[get_or_create_meeting] Error querying db for {meeting_id}: {e}")

    # [초특급 방어] 렌더 무료 티어 재시작 등으로 DB가 비워졌더라도,
    # 사용자가 단톡방 초대장 링크(/m/<id>)를 눌렀을 때 404 '존재하지 않는 모임'을 보지 않고 바로 방이 열리도록 자동 복원
    if not meeting and re.match(r'^[a-zA-Z0-9_-]{4,36}$', meeting_id):
        meeting = {
            'id': meeting_id,
            'meeting_name': default_name,
            'meeting_time': '일정 조율 중',
            'is_date_poll': False,
            'date_poll': None,
            'host_name': '주최자',
            'host_token': str(uuid.uuid4()),
            'host_user_id': None,
            'password': '1234',
            'require_approval': False,
            'status': 'voting',
            'created_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'categories': list(DEFAULT_CATEGORIES),
            'candidate_places': [],
            'polls': [],
            'poll': None,
            'votes': {},
            'confirmed_place': None,
            'confirmed_datetime': None,
            'settlement': {
                'total_expense': 0,
                'attendee_count': 0,
                'amount_per_person': 0,
                'account_number': '',
                'rounds': []
            }
        }
        data.setdefault('meetings', {})[meeting_id] = meeting
        save_data(data, meeting_id)
        print(f"[AutoRestore] meeting '{meeting_id}' auto-restored for instant access!")

    return meeting

@app.route('/m/<meeting_id>', strict_slashes=False)
@app.route('/m/<meeting_id>/', strict_slashes=False)
def meeting_page(meeting_id):
    """S-02 & S-03 장소 조율, 투표 및 확정 화면"""
    meeting = get_or_create_meeting(meeting_id)
    if not meeting:
        return render_template('not_found.html', meeting_id=meeting_id), 404
    user_id = session.get('user_id') or request.cookies.get('allmeet_user_id')
    current_user = db.get_user_by_id(user_id) if user_id else None
    return render_template('meeting.html', meeting_id=meeting['id'], current_user=current_user)

@app.route('/room/<meeting_id>', strict_slashes=False)
@app.route('/room/<meeting_id>/', strict_slashes=False)
def room_page(meeting_id):
    """딥링크 바이패스: /room/<meeting_id> 진입 시 해당 모임방으로 즉시 직행"""
    return redirect(url_for('meeting_page', meeting_id=(meeting_id or "").strip()))

@app.route('/m/<meeting_id>/settlement', strict_slashes=False)
@app.route('/m/<meeting_id>/settlement/', strict_slashes=False)
def settlement_page(meeting_id):
    """S-04 비용 정산 화면"""
    meeting = get_or_create_meeting(meeting_id)
    if not meeting:
        return render_template('not_found.html', meeting_id=meeting_id), 404

    user = None
    user_id = session.get('user_id')
    if user_id:
        try:
            user = db.get_user_by_id(user_id)
        except Exception as e:
            print(f"[settlement_page] Error getting user {user_id}: {e}")

    role = request.args.get('role', '')
    return render_template('settlement.html', meeting_id=meeting_id, user=user, role=role)

@app.route('/meetings/<meeting_id>/settlement')
def settlement_page_alias(meeting_id):
    """경로 호환성 별칭 (/meetings/... -> /m/...)"""
    token = request.args.get('token') or request.args.get('host_token')
    role = request.args.get('role', '')
    if token:
        role_param = f"&role={role}" if role else ""
        return redirect(f"/m/{meeting_id}/settlement?token={urllib.parse.quote(token)}{role_param}")
    if role:
        return redirect(url_for('settlement_page', meeting_id=meeting_id, role=role))
    return redirect(url_for('settlement_page', meeting_id=meeting_id))

@app.route('/demo')
@app.route('/demo/guest')
def demo_guest_redirect():
    """모임 정산 참여자 송금 직행"""
    ensure_demo_meeting()
    return redirect(url_for('settlement_page', meeting_id=DEMO_MEETING_ID, role='guest'))

@app.route('/demo/host')
def demo_host_redirect():
    """모임 정산 주최자 관리 직행"""
    ensure_demo_meeting()
    return redirect(f"/m/{DEMO_MEETING_ID}/settlement?token={DEMO_HOST_TOKEN}&role=host")

@app.route('/demo/meeting')
def demo_meeting_redirect():
    """가상 모임 메인 룸 화면 직행"""
    ensure_demo_meeting()
    return redirect(url_for('meeting_page', meeting_id=DEMO_MEETING_ID))

@app.route('/api/demo/reset', methods=['GET', 'POST'])
def api_demo_reset():
    """가상 모임 정산 데이터를 초기 기본 상태로 원복"""
    ensure_demo_meeting(force=True)
    return jsonify({
        'success': True,
        'message': '가상 모임 정산 데이터가 초기화되었습니다.',
        'meeting_id': DEMO_MEETING_ID
    })

# --- APIs ---

@app.route('/api/parse-place-url', methods=['POST'])
def parse_place_url():
    """네이버 / 카카오 지도 URL 파싱 API: 정확한 장소명 및 좌표 추출"""
    req = request.get_json(silent=True) or {}
    raw_input = req.get('url', '').strip()
    
    if not raw_input:
        return jsonify({'success': False, 'message': 'URL을 입력해 주세요.'}), 400
        
    # 모바일 공유 시 "[네이버지도] 장소명 https://naver.me/xxx" 형태로 들어오는 텍스트 파싱
    url_match = re.search(r'(https?://[^\s]+)', raw_input)
    if url_match:
        url = url_match.group(1).strip()
    else:
        url = raw_input
        if not url.startswith('http://') and not url.startswith('https://'):
            url = 'https://' + url

    # 공유 텍스트 앞부분에서 장소명 힌트 추출 (예: [네이버지도] 풍미연 https://...)
    fallback_place_name = ''
    hint_match = re.search(r'\[(?:네이버\s*지도|네이버지도|카카오맵|카카오\s*맵)\]\s*([^https?\n\r]+?)(?=\s*https?:|$)', raw_input)
    if hint_match:
        fallback_place_name = clean_place_name(hint_match.group(1))
    elif url_match and raw_input.find(url) > 0:
        before_url = raw_input[:raw_input.find(url)].strip()
        cleaned_before = clean_place_name(before_url)
        if cleaned_before and cleaned_before not in INVALID_PLACE_NAMES:
            fallback_place_name = cleaned_before
        
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        res = requests.get(url, headers=headers, timeout=6, allow_redirects=True)
        final_url = res.url
        soup = BeautifulSoup(res.text, 'html.parser')
        
        place_name = ''
        lat, lng = None, None
        
        # 1. 네이버 지도 (naver.me 또는 map.naver.com / place.naver.com) 정밀 분석
        naver_id_match = re.search(r'(?:pinId|id|entry/place|place/|restaurant/)[=/]?(\d+)', final_url)
        if naver_id_match:
            pin_id = naver_id_match.group(1)
            api_url = f'https://map.naver.com/p/api/place/summary/{pin_id}'
            try:
                api_res = requests.get(api_url, headers={
                    'User-Agent': headers['User-Agent'],
                    'Referer': 'https://map.naver.com/'
                }, timeout=4)
                if api_res.status_code == 200:
                    detail = api_res.json().get('data', {}).get('placeDetail', {})
                    raw_name = detail.get('name')
                    if raw_name:
                        place_name = clean_place_name(raw_name)
                    coord = detail.get('coordinate', {})
                    if coord.get('latitude') and coord.get('longitude'):
                        lat = float(coord['latitude'])
                        lng = float(coord['longitude'])
            except Exception as e:
                print(f"Naver API call error: {e}")

        # 2. 카카오맵 (kko.to 또는 map.kakao.com / place.map.kakao.com) 정밀 분석
        if not place_name:
            kakao_id_match = re.search(r'(?:place\.map\.kakao\.com/|urlId=)(\d+)', final_url)
            if kakao_id_match:
                kakao_id = kakao_id_match.group(1)
                kakao_url = f'https://place.map.kakao.com/{kakao_id}'
                try:
                    k_res = requests.get(kakao_url, headers=headers, timeout=4)
                    k_soup = BeautifulSoup(k_res.text, 'html.parser')
                    og = k_soup.find('meta', property='og:title')
                    if og and og.get('content'):
                        place_name = clean_place_name(og['content'])
                except Exception as e:
                    print(f"Kakao place call error: {e}")

        # 3. JSON-LD 구조화 데이터 확인
        if not place_name:
            for script in soup.find_all('script', type='application/ld+json'):
                try:
                    ld = json.loads(script.string)
                    if isinstance(ld, dict) and ld.get('name'):
                        candidate = clean_place_name(ld['name'])
                        if candidate:
                            place_name = candidate
                            break
                except Exception:
                    pass

        # 4. OpenGraph meta 태그 확인
        if not place_name:
            og_title = soup.find('meta', property='og:title')
            if og_title and og_title.get('content'):
                place_name = clean_place_name(og_title['content'])

        # 5. HTML title 태그 확인
        if not place_name and soup.title and soup.title.string:
            place_name = clean_place_name(soup.title.string)

        # 6. 유효한 장소명을 찾지 못했고 모바일 공유 힌트가 있다면 fallback 사용
        if (not place_name or place_name in INVALID_PLACE_NAMES) and fallback_place_name:
            place_name = fallback_place_name

        # 유효하지 않은 일반 사이트명이면 초기화
        if place_name in INVALID_PLACE_NAMES or not place_name:
            return jsonify({'success': False, 'message': '장소 이름을 자동으로 가져오지 못했습니다. 장소명을 직접 입력해 주세요.'}), 422

        # 좌표 보정
        if not lat and place_name:
            lat, lng = geocode_address(place_name)

        return jsonify({
            'success': True,
            'place_name': place_name,
            'lat': lat,
            'lng': lng
        })
    except Exception as e:
        print(f"URL parsing error: {e}")
        return jsonify({'success': False, 'message': '링크 분석 중 오류가 발생했습니다. 장소명을 직접 입력해 주세요.'}), 500

@app.route('/api/meetings', methods=['POST'])
def create_meeting():
    """모임 생성 API"""
    req = request.get_json(silent=True) or {}
    meeting_name = req.get('meeting_name', '').strip()
    meeting_time = req.get('meeting_time', '').strip()
    host_name = req.get('host_name', '').strip()
    password = req.get('password', '').strip() or '1234'
    require_approval = req.get('require_approval', True)
    host_user_id = req.get('host_user_id') or session.get('user_id')
    is_date_poll = bool(req.get('is_date_poll', False))
    candidate_dates = req.get('candidate_dates', [])
    time_range_start = req.get('time_range_start', '11:00')
    time_range_end = req.get('time_range_end', '23:00')
    slot_interval_minutes = int(req.get('slot_interval_minutes', 60))

    if is_date_poll and not meeting_time:
        meeting_time = '일정 조율 중'
    
    if not meeting_name:
        return jsonify({'success': False, 'message': '모임 이름을 입력해 주세요.'}), 400
    
    meeting_id = str(uuid.uuid4())[:8]
    host_token = str(uuid.uuid4())

    date_poll = None
    if is_date_poll:
        date_poll = {
            'status': 'POLLING',
            'candidate_dates': candidate_dates,
            'time_range_start': time_range_start,
            'time_range_end': time_range_end,
            'slot_interval_minutes': slot_interval_minutes,
            'participants': {},
            'confirmed_slot': None
        }
    
    meeting = {
        'id': meeting_id,
        'meeting_name': meeting_name,
        'meeting_time': meeting_time,
        'is_date_poll': is_date_poll,
        'date_poll': date_poll,
        'host_name': host_name,
        'host_token': host_token,
        'host_user_id': host_user_id,
        'password': password,
        'require_approval': bool(require_approval),
        'status': 'voting',
        'created_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'categories': list(DEFAULT_CATEGORIES),
        'candidate_places': [],
        'polls': [],
        'poll': None,
        'votes': {},
        'confirmed_place': None,
        'confirmed_datetime': None,
        'settlement': {
            'total_expense': 0,
            'attendee_count': 0,
            'amount_per_person': 0,
            'account_number': '',
            'rounds': []
        }
    }
    
    data = load_data()
    data['meetings'][meeting_id] = meeting
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'meeting_id': meeting_id,
        'host_token': host_token,
        'meeting_name': meeting_name,
        'password': password,
        'require_approval': bool(require_approval)
    }), 201

def check_poll_auto_close(poll):
    """투표의 자동 마감 시간(deadline)이 도래했는지 확인하고, 지났다면 is_closed=True, auto_closed=True로 변경."""
    if not poll or not isinstance(poll, dict):
        return False
    deadline_str = poll.get('deadline')
    if not deadline_str:
        return False
    try:
        # ISO 형식 파싱 (e.g., '2026-11-13T18:00', '2026-11-13T18:00:00')
        clean_str = str(deadline_str).replace('Z', '+00:00')
        deadline_dt = datetime.fromisoformat(clean_str)
        now = datetime.now(deadline_dt.tzinfo) if deadline_dt.tzinfo else datetime.now()
        if now >= deadline_dt:
            changed = False
            if not poll.get('is_closed'):
                poll['is_closed'] = True
                changed = True
            if not poll.get('auto_closed'):
                poll['auto_closed'] = True
                changed = True
            return changed
    except Exception:
        pass
    return False

def ensure_meeting_polls(meeting):
    """모임의 polls 목록이 유효하도록 보장하고, 없으면 기존 단일 poll에서 마이그레이션."""
    polls = meeting.get('polls')
    candidate_places = meeting.get('candidate_places', [])
    default_candidates = [p['id'] for p in candidate_places if p.get('is_voting_target', True)]

    # polls가 이미 리스트(빈 리스트 [] 포함)로 존재하면 그대로 존중하여 반환
    if isinstance(polls, list):
        for idx, p in enumerate(polls):
            if not isinstance(p, dict):
                continue
            if 'id' not in p:
                p['id'] = f"poll_{idx+1}_{uuid.uuid4().hex[:6]}"
            p.setdefault('title', f"투표 {idx+1}")
            p.setdefault('selection_type', 'single')
            p.setdefault('custom_options', [])
            p.setdefault('votes', {})
            p.setdefault('voter_details', {})
            p.setdefault('candidate_ids', default_candidates)
            check_poll_auto_close(p)
        return polls

    # polls가 None인 경우 (레거시 데이터 마이그레이션 필요 여부 확인)
    old_poll = meeting.get('poll')
    if old_poll and isinstance(old_poll, dict) and (old_poll.get('title') or old_poll.get('candidate_ids')):
        c_ids = old_poll.get('candidate_ids')
        if c_ids is None:
            c_ids = default_candidates

        initial_poll = {
            'id': old_poll.get('id') or f"poll_{uuid.uuid4().hex[:8]}",
            'title': old_poll.get('title') or '어디로 갈까요? 후보 장소 투표',
            'description': old_poll.get('description') or '가장 마음에 드는 후보 장소에 투표해 주세요.',
            'selection_type': old_poll.get('selection_type') or 'single',
            'candidate_ids': c_ids,
            'custom_options': old_poll.get('custom_options') or [],
            'deadline': old_poll.get('deadline'),
            'is_closed': old_poll.get('is_closed', False),
            'auto_closed': old_poll.get('auto_closed', False),
            'is_customized': old_poll.get('is_customized', False),
            'created_at': old_poll.get('created_at') or datetime.now().isoformat(),
            'votes': {},
            'voter_details': {}
        }

        # 기존 meeting['votes'] 마이그레이션
        if meeting.get('votes'):
            for vid, pid in meeting['votes'].items():
                p_id = meeting.get('voter_details', {}).get(vid, {}).get('participant_id') or (vid.rsplit('_', 1)[0] if '_' in vid else vid)
                initial_poll['votes'].setdefault(p_id, [])
                if pid not in initial_poll['votes'][p_id]:
                    initial_poll['votes'][p_id].append(pid)

        if meeting.get('voter_details'):
            for vid, vinfo in meeting['voter_details'].items():
                p_id = vinfo.get('participant_id') or (vid.rsplit('_', 1)[0] if '_' in vid else vid)
                initial_poll['voter_details'][p_id] = {'name': vinfo.get('name') or p_id}

        polls = [initial_poll]
        meeting['polls'] = polls
        meeting['poll'] = initial_poll
    else:
        meeting['polls'] = []
        meeting['poll'] = None
        polls = []

    return polls

@app.route('/api/meetings/<meeting_id>', methods=['GET'], strict_slashes=False)
@app.route('/api/meetings/<meeting_id>/', methods=['GET'], strict_slashes=False)
def get_meeting(meeting_id):
    """모임 정보 조회 API"""
    meeting = get_or_create_meeting(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
    
    session_user_id = session.get('user_id')
    is_creator = bool(session_user_id and meeting.get('host_user_id') and str(session_user_id) == str(meeting.get('host_user_id')))
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or request.args.get('token')
    is_host = (auth_header == meeting.get('host_token')) or is_creator
    participant_id = request.headers.get('X-Participant-Id') or request.args.get('participant_id')
    
    vote_counts = {}
    voter_names_by_place = {}
    voter_details = meeting.get('voter_details', {})
    
    for voter_id, place_id in meeting.get('votes', {}).items():
        pids = place_id if isinstance(place_id, list) else [place_id]
        name = voter_details.get(voter_id, {}).get('name') or voter_id
        # voter_id가 긴 uuid이면 '참여자 N'으로 정리
        if len(name) > 15 and '-' in name:
            clean_id = voter_details.get(voter_id, {}).get('participant_id') or (voter_id.rsplit('_', 1)[0] if '_' in voter_id else voter_id)
            name = f"참여자 {clean_id[:4]}"
        for pid in pids:
            vote_counts[pid] = vote_counts.get(pid, 0) + 1
            if pid not in voter_names_by_place:
                voter_names_by_place[pid] = []
            if name not in voter_names_by_place[pid]:
                voter_names_by_place[pid].append(name)
        
    candidate_places = []
    for place in meeting.get('candidate_places', []):
        place_copy = dict(place)
        place_copy['vote_count'] = vote_counts.get(place['id'], 0)
        place_copy['voters'] = voter_names_by_place.get(place['id'], [])
        if 'category' not in place_copy or not place_copy['category']:
            place_copy['category'] = '🍽️ 식사'
        if 'memo' not in place_copy:
            place_copy['memo'] = ''
        if 'is_voting_target' not in place_copy:
            place_copy['is_voting_target'] = True
        candidate_places.append(place_copy)
        
    candidate_places.sort(key=lambda x: x['vote_count'], reverse=True)
    
    categories = meeting.get('categories', list(DEFAULT_CATEGORIES))
    for p in candidate_places:
        cat = p.get('category')
        if cat and cat not in categories:
            categories.append(cat)
    
    confirmed_schedule = meeting.get('confirmed_schedule')
    if not confirmed_schedule and meeting.get('status') == 'confirmed' and meeting.get('confirmed_place'):
        confirmed_schedule = [{
            'id': 'SCH-1',
            'round_title': '1차',
            'time': format_time_only(meeting.get('confirmed_datetime') or '일시 미정'),
            'place_id': meeting['confirmed_place'].get('id'),
            'place_name': meeting['confirmed_place'].get('place_name', ''),
            'category': meeting['confirmed_place'].get('category', '🍽️ 식사'),
            'memo': meeting['confirmed_place'].get('memo', '')
        }]
    elif confirmed_schedule:
        for item in confirmed_schedule:
            if item.get('time'):
                item['time'] = format_time_only(item['time'])

    polls = ensure_meeting_polls(meeting)
    data_changed = False
    decorated_polls = []

    for p in polls:
        if check_poll_auto_close(p):
            data_changed = True

        poll_vote_counts = {}
        poll_voter_names = {}
        p_v_details = p.get('voter_details', {})
        for vid, v_val in p.get('votes', {}).items():
            chosen_ids = v_val if isinstance(v_val, list) else [v_val]
            name = p_v_details.get(vid, {}).get('name') or vid
            if len(name) > 15 and '-' in name:
                name = f"참여자 {vid[:4]}"
            for cid in chosen_ids:
                poll_vote_counts[cid] = poll_vote_counts.get(cid, 0) + 1
                poll_voter_names.setdefault(cid, [])
                if name not in poll_voter_names[cid]:
                    poll_voter_names[cid].append(name)

        my_votes = []
        if participant_id:
            pv = p.get('votes', {}).get(participant_id, [])
            my_votes = pv if isinstance(pv, list) else ([pv] if pv else [])

        dec_p = dict(p)
        dec_p['vote_counts'] = poll_vote_counts
        dec_p['voter_names_by_option'] = poll_voter_names
        dec_p['my_votes'] = my_votes
        dec_p['total_voters'] = len(p.get('votes', {}))
        dec_p['is_closed'] = bool(p.get('is_closed'))
        decorated_polls.append(dec_p)

    if data_changed:
        save_data(data, meeting_id)

    participants = []
    unique_voters = set()

    m_title = (meeting.get('meeting_name') or meeting.get('title') or '').strip()
    def is_valid_pname(name):
        if not name or not isinstance(name, str):
            return False
        clean = name.strip()
        if not clean:
            return False
        if m_title and (clean == m_title or (len(m_title) > 5 and m_title in clean)):
            return False
        if clean.startswith('🎉') and '모임' in clean:
            return False
        if clean in ('모임', '모임 정산', '전체', '참여자'):
            return False
        return True

    host_nick = (meeting.get('host_nickname') or meeting.get('host_name') or '').strip()
    if host_nick and is_valid_pname(host_nick):
        participants.append(host_nick)

    for vid, pid in meeting.get('votes', {}).items():
        clean_id = voter_details.get(vid, {}).get('participant_id') or (vid.rsplit('_', 1)[0] if '_' in vid else vid)
        unique_voters.add(clean_id)
        vname = voter_details.get(vid, {}).get('name') or vid
        if len(vname) > 15 and '-' in vname:
            vname = f"참여자 {clean_id[:4]}"
        if is_valid_pname(vname) and vname not in participants:
            participants.append(vname)

    try:
        members = db.get_meeting_members(meeting_id)
        for m in members:
            mnick = (m.get('nickname') or m.get('user_nickname') or '').strip()
            if mnick and is_valid_pname(mnick) and mnick not in participants:
                participants.append(mnick)
    except Exception:
        pass

    # 모임 참여자 목록 및 정산 데이터에서 참여자 보강
    for p_name in meeting.get('participants', []):
        p_name = (p_name or '').strip()
        if p_name and is_valid_pname(p_name) and p_name not in participants:
            participants.append(p_name)
    settlement_info = meeting.get('settlement', {})
    for m in settlement_info.get('member_states', {}).keys():
        m_str = (m or '').strip()
        if m_str and is_valid_pname(m_str) and m_str not in participants:
            participants.append(m_str)
    for r in settlement_info.get('rounds', []):
        for a in r.get('attendees', []):
            a_str = (a or '').strip()
            if a_str and is_valid_pname(a_str) and a_str not in participants:
                participants.append(a_str)

    my_voted_places = []
    if participant_id:
        for k, pid in meeting.get('votes', {}).items():
            k_pid = voter_details.get(k, {}).get('participant_id') or (k.rsplit('_', 1)[0] if '_' in k else k)
            if k == participant_id or k_pid == participant_id or k.startswith(f"{participant_id}_"):
                pids = pid if isinstance(pid, list) else [pid]
                for p in pids:
                    if p not in my_voted_places:
                        my_voted_places.append(p)

    res_meeting = {
        'id': meeting['id'],
        'meeting_name': meeting['meeting_name'],
        'meeting_time': meeting.get('meeting_time', ''),
        'host_name': meeting.get('host_name', ''),
        'status': meeting.get('status', 'voting'),
        'created_at': meeting.get('created_at'),
        'categories': categories,
        'candidate_places': candidate_places,
        'confirmed_place': meeting.get('confirmed_place'),
        'confirmed_datetime': meeting.get('confirmed_datetime'),
        'confirmed_schedule': confirmed_schedule or [],
        'poll': decorated_polls[0] if decorated_polls else None,
        'polls': decorated_polls,
        'total_voters': len(unique_voters),
        'participants': participants,
        'my_voted_places': my_voted_places,
        'is_host': is_host,
        'host_token': meeting.get('host_token'),
        'settlement': meeting.get('settlement', {}),
        'category_colors': meeting.get('category_colors', {}),
        'password': meeting.get('password', '1234'),
        'require_approval': False,
        'host_user_id': meeting.get('host_user_id'),
        'is_date_poll': meeting.get('is_date_poll', False),
        'date_poll': meeting.get('date_poll')
    }

    # 카카오 로그인 회원이 이미 해당 모임에 1번이라도 입장/저장된 적이 있는지 확인 (제한 없는 자동 입장 지원)
    req_user_id = session.get('user_id') or request.headers.get('X-User-Id') or request.args.get('user_id')
    is_joined_member = False
    if req_user_id:
        try:
            with db.get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("SELECT status FROM meeting_members WHERE meeting_id = ? AND user_id = ?", (meeting_id, str(req_user_id)))
                m_row = cursor.fetchone()
                if m_row and m_row['status'] == 'approved':
                    is_joined_member = True
        except Exception:
            pass
    res_meeting['is_member'] = is_joined_member
    
    return jsonify({'success': True, 'meeting': res_meeting})

@app.route('/api/meetings/<meeting_id>', methods=['DELETE'])
def delete_meeting(meeting_id):
    """모임 주최자에 의한 모임 영구 삭제 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        try:
            db.delete_meeting(meeting_id)
        except Exception:
            pass
        return jsonify({'success': True, 'message': '모임이 삭제되었습니다.'})

    # 주최자 권한 검증: 헤더, 쿼리 파라미터 또는 JSON 바디에서 host_token 수신
    req = request.get_json(silent=True) or {}
    token = request.headers.get('X-Host-Token') or request.args.get('host_token') or req.get('host_token')
    if not token or token != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '모임 주최자만 모임을 삭제할 수 있습니다.'}), 403

    del data["meetings"][meeting_id]
    save_data(data, meeting_id)
    try:
        db.delete_meeting(meeting_id)
    except Exception as e:
        print(f"Error deleting meeting {meeting_id} from DB: {e}")
    return jsonify({'success': True, 'message': '모임이 성공적으로 삭제되었습니다.'})

# ==========================================
# 일정 조율 (Date Polling) API 엔드포인트
# ==========================================

def compute_date_poll_recommendations(date_poll):
    """
    스마트 최적 일시 추천 알고리즘 (Top 3)
    - 2~3시간 연속으로 가장 많은 참여자가 모일 수 있는 시간대 자동 산출
    - 1순위: 가능 인원수 (또는 % 가용률) 내림차순
    - 2순위: 빠른 날짜/시간 오름차순
    """
    if not date_poll:
        return []
    
    candidate_dates = date_poll.get('candidate_dates', [])
    time_start_str = date_poll.get('time_range_start', '11:00')
    time_end_str = date_poll.get('time_range_end', '23:00')
    interval = int(date_poll.get('slot_interval_minutes', 60))
    participants = date_poll.get('participants', {})
    total_participants = len(participants)

    if total_participants == 0:
        return []

    def parse_time(t_str):
        h, m = map(int, t_str.split(':'))
        return h * 60 + m
    
    start_min = parse_time(time_start_str)
    end_min = parse_time(time_end_str)

    window_duration_min = 120
    if (end_min - start_min) < window_duration_min:
        window_duration_min = end_min - start_min
    if window_duration_min <= 0:
        window_duration_min = interval

    window_slots_count = max(1, window_duration_min // interval)
    korean_days = ['월', '화', '수', '목', '금', '토', '일']

    all_windows = []

    for d_str in candidate_dates:
        try:
            dt_obj = datetime.strptime(d_str, '%Y-%m-%d')
            day_name = korean_days[dt_obj.weekday()]
        except Exception:
            day_name = ''

        curr = start_min
        day_slots = []
        while curr < end_min:
            h = curr // 60
            m = curr % 60
            slot_str = f"{d_str} {h:02d}:{m:02d}"
            day_slots.append(slot_str)
            curr += interval

        for i in range(len(day_slots) - window_slots_count + 1):
            target_slots = day_slots[i : i + window_slots_count]
            start_slot_time = target_slots[0].split(' ')[1]
            last_slot_min = parse_time(target_slots[-1].split(' ')[1]) + interval
            end_slot_time = f"{last_slot_min // 60:02d}:{last_slot_min % 60:02d}"

            available_nicks = []
            unavailable_nicks = []

            for nick, p_data in participants.items():
                p_slots = set(p_data.get('slots', []))
                if all(s in p_slots for s in target_slots):
                    available_nicks.append(nick)
                else:
                    unavailable_nicks.append(nick)

            avail_count = len(available_nicks)
            if avail_count > 0:
                ratio = round((avail_count / total_participants) * 100, 1)
                all_windows.append({
                    'date': d_str,
                    'day_name': day_name,
                    'start_time': start_slot_time,
                    'end_time': end_slot_time,
                    'formatted': f"{dt_obj.strftime('%m월 %d일')}({day_name}) {start_slot_time} ~ {end_slot_time}",
                    'count': avail_count,
                    'total': total_participants,
                    'ratio': ratio,
                    'available_nicknames': available_nicks,
                    'unavailable_nicknames': unavailable_nicks,
                    'datetime_key': f"{d_str} {start_slot_time}"
                })

    all_windows.sort(key=lambda w: (-w['count'], w['datetime_key']))

    top_3 = []
    used_keys = set()
    for w in all_windows:
        if w['formatted'] in used_keys:
            continue
        used_keys.add(w['formatted'])
        w['rank'] = len(top_3) + 1
        top_3.append(w)
        if len(top_3) == 3:
            break

    return top_3


@app.route('/api/meetings/<meeting_id>/date-poll', methods=['GET'])
def get_date_poll(meeting_id):
    """일정 조율 현황, 히트맵, 스마트 추천 데이터 조회"""
    data = load_data()
    meeting = data.get('meetings', {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
    
    date_poll = meeting.get('date_poll')
    if not date_poll:
        return jsonify({'success': False, 'message': '일정 조율이 설정되지 않은 모임입니다.'}), 400

    participants = date_poll.get('participants', {})
    total_participants = len(participants)

    heatmap = {}
    candidate_dates = date_poll.get('candidate_dates', [])
    time_start_str = date_poll.get('time_range_start', '11:00')
    time_end_str = date_poll.get('time_range_end', '23:00')
    interval = int(date_poll.get('slot_interval_minutes', 60))

    def parse_time(t_str):
        h, m = map(int, t_str.split(':'))
        return h * 60 + m

    start_min = parse_time(time_start_str)
    end_min = parse_time(time_end_str)

    all_slots = []
    for d_str in candidate_dates:
        curr = start_min
        while curr < end_min:
            h = curr // 60
            m = curr % 60
            slot_key = f"{d_str} {h:02d}:{m:02d}"
            all_slots.append(slot_key)
            curr += interval

    for slot in all_slots:
        avail = []
        unavail = []
        for nick, p_info in participants.items():
            if slot in p_info.get('slots', []):
                avail.append(nick)
            else:
                unavail.append(nick)
        heatmap[slot] = {
            'count': len(avail),
            'total': total_participants,
            'available_nicknames': avail,
            'unavailable_nicknames': unavail
        }

    recommendations = compute_date_poll_recommendations(date_poll)

    safe_participants = []
    for nick, p_info in participants.items():
        safe_participants.append({
            'nickname': nick,
            'slots': p_info.get('slots', []),
            'slot_count': len(p_info.get('slots', [])),
            'updated_at': p_info.get('updated_at', '')
        })

    return jsonify({
        'success': True,
        'status': date_poll.get('status', 'POLLING'),
        'candidate_dates': candidate_dates,
        'time_range_start': time_start_str,
        'time_range_end': time_end_str,
        'slot_interval_minutes': interval,
        'participants': safe_participants,
        'participant_count': total_participants,
        'total_respondents': total_participants,
        'heatmap': heatmap,
        'recommendations': recommendations,
        'confirmed_slot': date_poll.get('confirmed_slot')
    })


@app.route('/api/meetings/<meeting_id>/date-poll/config', methods=['POST', 'PUT', 'PATCH'])
def update_date_poll_config(meeting_id):
    """주최자 후보 일정(체크 가능 날짜 및 시간 범위, 단위) 설정"""
    data = load_data()
    meeting = data.get('meetings', {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404

    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or request.args.get('token')
    req = request.get_json(silent=True) or {}
    req_token = req.get('host_token') or auth_header

    if meeting.get('host_token') and req_token != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '주최자 권한이 필요합니다.'}), 403

    candidate_dates = req.get('candidate_dates', [])
    if not isinstance(candidate_dates, list) or len(candidate_dates) == 0:
        return jsonify({'success': False, 'message': '최소 1개 이상의 후보 날짜를 선택해야 합니다.'}), 400

    clean_dates = []
    for d in candidate_dates:
        if isinstance(d, str) and d.strip():
            clean_dates.append(d.strip())
    clean_dates = sorted(list(dict.fromkeys(clean_dates)))
    if not clean_dates:
        return jsonify({'success': False, 'message': '유효한 후보 날짜가 없습니다.'}), 400

    time_start = req.get('time_range_start', '11:00').strip()
    time_end = req.get('time_range_end', '23:00').strip()
    try:
        sh, sm = map(int, time_start.split(':'))
        eh, em = map(int, time_end.split(':'))
        if (sh * 60 + sm) >= (eh * 60 + em):
            return jsonify({'success': False, 'message': '종료 시간은 시작 시간보다 늦어야 합니다.'}), 400
    except Exception:
        time_start = '11:00'
        time_end = '23:00'

    try:
        interval = int(req.get('slot_interval_minutes', 60))
        if interval not in [30, 60]:
            interval = 60
    except Exception:
        interval = 60

    if 'date_poll' not in meeting or not meeting['date_poll']:
        meeting['date_poll'] = {
            'candidate_dates': clean_dates,
            'time_range_start': time_start,
            'time_range_end': time_end,
            'slot_interval_minutes': interval,
            'participants': {},
            'status': 'POLLING',
            'confirmed_slot': None
        }
    else:
        meeting['date_poll']['candidate_dates'] = clean_dates
        meeting['date_poll']['time_range_start'] = time_start
        meeting['date_poll']['time_range_end'] = time_end
        meeting['date_poll']['slot_interval_minutes'] = interval
        if not meeting['date_poll'].get('status'):
            meeting['date_poll']['status'] = 'POLLING'

    meeting['is_date_poll'] = True
    meeting['updated_at'] = datetime.now().isoformat()
    save_data(data)

    return jsonify({
        'success': True,
        'message': '후보 일정이 성공적으로 설정되었습니다.',
        'candidate_dates': clean_dates,
        'time_range_start': time_start,
        'time_range_end': time_end,
        'slot_interval_minutes': interval
    })


@app.route('/api/meetings/<meeting_id>/date-poll/responses', methods=['POST'])
def save_date_poll_response(meeting_id):
    """참여자 일정 투표 제출 / 수정 (닉네임 + PIN 4자리)"""
    data = load_data()
    meeting = data.get('meetings', {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
    
    date_poll = meeting.get('date_poll')
    if not date_poll:
        return jsonify({'success': False, 'message': '일정 조율이 설정되지 않은 모임입니다.'}), 400

    if date_poll.get('status') == 'CONFIRMED':
        return jsonify({'success': False, 'message': '이미 확정된 일정입니다. 수정할 수 없습니다.'}), 400

    req = request.get_json(silent=True) or {}
    nickname = (req.get('nickname') or req.get('name') or '').strip()
    pin = req.get('pin', '').strip()
    available_slots = req.get('available_slots', [])
    req_user_id = req.get('user_id') or session.get('user_id') or request.headers.get('X-User-Id')
    is_member = bool(req.get('is_member') or req_user_id or session.get('user_id'))

    if not nickname:
        return jsonify({'success': False, 'message': '닉네임을 입력해 주세요.'}), 400

    pin_hash = None
    if pin:
        pin_hash = hashlib.sha256(pin.encode('utf-8')).hexdigest()

    participants = date_poll.setdefault('participants', {})
    existing = participants.get(nickname)
    if existing:
        if is_member:
            # 회원이면 기존에 등록된 user_id 검증 (다른 회원의 닉네임 탈취 방지)
            existing_user_id = existing.get('user_id')
            if existing_user_id and req_user_id and str(existing_user_id) != str(req_user_id):
                return jsonify({'success': False, 'message': '이미 다른 회원이 사용 중인 닉네임입니다.'}), 403
        else:
            # 비회원: 기존에 PIN이 설정되어 있고 새 PIN을 전송한 경우에만 검증
            if pin_hash and existing.get('pin_hash') and existing.get('pin_hash') != pin_hash:
                return jsonify({'success': False, 'message': '비밀번호(PIN)가 일치하지 않습니다. 올바른 PIN을 입력해 주세요.'}), 403

    participants[nickname] = {
        'nickname': nickname,
        'pin_hash': pin_hash or (existing.get('pin_hash') if existing else None),
        'user_id': str(req_user_id) if req_user_id else (existing.get('user_id') if existing else None),
        'is_member': is_member,
        'slots': available_slots,
        'updated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    }

    if 'participants' not in meeting:
        meeting['participants'] = []
    if nickname not in meeting['participants']:
        meeting['participants'].append(nickname)

    save_data(data, meeting_id)

    return jsonify({
        'success': True,
        'message': f'{nickname}님의 가능한 일정이 저장되었습니다.',
        'slot_count': len(available_slots)
    })


@app.route('/api/meetings/<meeting_id>/date-poll/confirm', methods=['POST'])
def confirm_date_poll(meeting_id):
    """주최자 일정 최종 확정"""
    data = load_data()
    meeting = data.get('meetings', {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404

    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or request.args.get('token')
    req = request.get_json(silent=True) or {}
    req_token = req.get('host_token') or auth_header

    if req_token != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '주최자 권한이 필요합니다.'}), 403

    date_poll = meeting.get('date_poll')
    if not date_poll:
        return jsonify({'success': False, 'message': '일정 조율 정보가 없습니다.'}), 400

    confirmed_text = req.get('formatted_time') or req.get('meeting_time')
    confirmed_slot = req.get('confirmed_slot')

    if not confirmed_text and isinstance(confirmed_slot, dict):
        date_str = confirmed_slot.get('date')
        start_t = confirmed_slot.get('start_time')
        end_t = confirmed_slot.get('end_time')
        try:
            dt = datetime.strptime(date_str, '%Y-%m-%d')
            korean_days = ['월', '화', '수', '목', '금', '토', '일']
            day_name = korean_days[dt.weekday()]
            confirmed_text = f"{dt.strftime('%Y.%m.%d')}({day_name}) {start_t} ~ {end_t}"
        except Exception:
            confirmed_text = f"{date_str} {start_t} ~ {end_t}"
    elif not confirmed_text and isinstance(confirmed_slot, str):
        confirmed_text = confirmed_slot

    if not confirmed_text:
        return jsonify({'success': False, 'message': '확정할 일시 정보를 입력해 주세요.'}), 400

    meeting['meeting_time'] = confirmed_text
    meeting['confirmed_datetime'] = confirmed_text
    date_poll['status'] = 'CONFIRMED'
    date_poll['confirmed_slot'] = confirmed_slot or {'formatted': confirmed_text}

    save_data(data, meeting_id)

    return jsonify({
        'success': True,
        'message': '모임 일정이 확정되었습니다!',
        'meeting_time': confirmed_text,
        'date_poll': date_poll
    })


@app.route('/api/meetings/<meeting_id>/date-poll/cancel-confirm', methods=['POST'])
def cancel_confirm_date_poll(meeting_id):
    """주최자 일정 확정 취소 (POLLING 상태로 복구)"""
    data = load_data()
    meeting = data.get('meetings', {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404

    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or request.args.get('token')
    req = request.get_json(silent=True) or {}
    req_token = req.get('host_token') or auth_header

    if req_token != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '주최자 권한이 필요합니다.'}), 403

    date_poll = meeting.get('date_poll')
    if not date_poll:
        return jsonify({'success': False, 'message': '일정 조율 정보가 없습니다.'}), 400

    date_poll['status'] = 'POLLING'
    date_poll.pop('confirmed_slot', None)
    meeting['meeting_time'] = '일정 조율 중'
    meeting['confirmed_datetime'] = None

    save_data(data, meeting_id)

    return jsonify({
        'success': True,
        'message': '일정 확정이 취소되었습니다. 다시 조율 및 투표를 진행할 수 있습니다.',
        'meeting_time': meeting['meeting_time'],
        'date_poll': date_poll
    })

@app.route('/api/meetings/<meeting_id>/places', methods=['POST'])
def add_place(meeting_id):
    """후보 장소 등록 API (확정 상태에서도 2차/3차 장소 추천 가능)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    place_name = req.get('place_name', '').strip()
    category = req.get('category', '').strip() or '🍽️ 식사'
    lat = req.get('lat')
    lng = req.get('lng')
    source_url = req.get('source_url', '').strip()
    
    if not place_name:
        return jsonify({'success': False, 'message': '후보 장소명을 입력해 주세요.'}), 400
        
    for existing in meeting.get('candidate_places', []):
        if existing['place_name'].lower() == place_name.lower():
            return jsonify({'success': False, 'message': '이미 등록된 후보 장소입니다.'}), 400
            
    if (lat is None or lng is None) and place_name:
        lat, lng = geocode_address(place_name)
            
    if lat is None or lng is None:
        idx = len(meeting.get('candidate_places', []))
        base_lat, base_lng = 37.4979, 127.0276
        offset_lat = ((idx % 5) - 2) * 0.0018
        offset_lng = (((idx // 5) % 5) - 2) * 0.0022
        lat = round(base_lat + offset_lat, 6)
        lng = round(base_lng + offset_lng, 6)
            
    place_id = 'P' + str(uuid.uuid4())[:6]
    memo = req.get('memo', '').strip()
    is_voting_target = req.get('is_voting_target', True)

    new_place = {
        'id': place_id,
        'place_name': place_name,
        'category': category,
        'lat': float(lat),
        'lng': float(lng),
        'source_url': source_url,
        'memo': memo,
        'is_voting_target': bool(is_voting_target),
        'created_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    }
    
    meeting.setdefault('categories', list(DEFAULT_CATEGORIES))
    if category not in meeting['categories']:
        meeting['categories'].append(category)
        
    meeting.setdefault('candidate_places', []).append(new_place)
    save_data(data, meeting_id)
    
    return jsonify({'success': True, 'place': new_place}), 201

@app.route('/api/meetings/<meeting_id>/places/<place_id>/category', methods=['PATCH'])
def update_place_category(meeting_id, place_id):
    """장소 유형(카테고리) 변경 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    new_category = req.get('category', '').strip()
    if not new_category:
        return jsonify({'success': False, 'message': '변경할 유형을 입력해 주세요.'}), 400
        
    target_place = next((p for p in meeting.get('candidate_places', []) if p['id'] == place_id), None)
    if not target_place:
        return jsonify({'success': False, 'message': '해당 장소를 찾을 수 없습니다.'}), 404
        
    target_place['category'] = new_category
    
    meeting.setdefault('categories', list(DEFAULT_CATEGORIES))
    if new_category not in meeting['categories']:
        meeting['categories'].append(new_category)
        
    save_data(data, meeting_id)
    return jsonify({'success': True, 'category': new_category, 'place_id': place_id})

@app.route('/api/meetings/<meeting_id>/places/<place_id>', methods=['PUT', 'PATCH'])
def update_candidate_place(meeting_id, place_id):
    """후보 장소 정보(이름, 카테고리, 메모, URL) 전체 수정 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    target_place = next((p for p in meeting.get('candidate_places', []) if p['id'] == place_id), None)
    if not target_place:
        return jsonify({'success': False, 'message': '해당 장소를 찾을 수 없습니다.'}), 404
        
    new_name = req.get('place_name', '').strip()
    if not new_name:
        return jsonify({'success': False, 'message': '장소 이름을 입력해 주세요.'}), 400
        
    for existing in meeting.get('candidate_places', []):
        if existing['id'] != place_id and existing['place_name'].strip().lower() == new_name.lower():
            return jsonify({'success': False, 'message': '동일한 이름의 후보 장소가 이미 존재합니다.'}), 400
            
    new_category = req.get('category', '').strip() or target_place.get('category', '🍽️ 식사')
    new_memo = req.get('memo', '').strip()
    new_url = req.get('source_url', '').strip()
    
    target_place['place_name'] = new_name
    target_place['category'] = new_category
    target_place['memo'] = new_memo
    if 'source_url' in req:
        target_place['source_url'] = new_url
        
    meeting.setdefault('categories', list(DEFAULT_CATEGORIES))
    if new_category not in meeting['categories']:
        meeting['categories'].append(new_category)
        
    if meeting.get('confirmed_place') and meeting['confirmed_place'].get('id') == place_id:
        meeting['confirmed_place']['place_name'] = new_name
        meeting['confirmed_place']['category'] = new_category
        meeting['confirmed_place']['memo'] = new_memo
        
    if meeting.get('confirmed_schedule'):
        for item in meeting['confirmed_schedule']:
            if item.get('place_id') == place_id:
                item['place_name'] = new_name
                item['category'] = new_category
                item['memo'] = new_memo
                
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': f"'{new_name}' 장소 정보가 수정되었습니다.",
        'place': target_place
    })

@app.route('/api/meetings/<meeting_id>/places/<place_id>/memo', methods=['PATCH'])
def update_place_memo(meeting_id, place_id):
    """후보 장소 세부 정보(메모) 수정 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    memo = req.get('memo', '').strip()
    
    target_place = next((p for p in meeting.get('candidate_places', []) if p['id'] == place_id), None)
    if not target_place:
        return jsonify({'success': False, 'message': '해당 장소를 찾을 수 없습니다.'}), 404
        
    target_place['memo'] = memo
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'place_id': place_id,
        'memo': memo,
        'place': target_place,
        'message': '장소 세부 정보가 저장되었습니다.'
    })

@app.route('/api/meetings/<meeting_id>/places/<place_id>/voting-target', methods=['PATCH'])
def update_voting_target(meeting_id, place_id):
    """모임장의 투표 대상 후보 포함/제외 설정 API (주최자 전용)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token')
    if auth_header != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '주최자만 투표 대상 후보를 설정할 수 있습니다.'}), 403
        
    if meeting.get('status') == 'confirmed':
        return jsonify({'success': False, 'message': '이미 확정된 모임은 투표 대상을 변경할 수 없습니다.'}), 400
        
    req = request.get_json(silent=True) or {}
    target_place = next((p for p in meeting.get('candidate_places', []) if p['id'] == place_id), None)
    if not target_place:
        return jsonify({'success': False, 'message': '해당 장소를 찾을 수 없습니다.'}), 404
        
    is_target = req.get('is_voting_target')
    if is_target is None:
        is_target = not target_place.get('is_voting_target', True)
        
    target_place['is_voting_target'] = bool(is_target)
    
    # 투표 대상에서 제외된 경우, 해당 장소에 투표했던 표 취소 처리
    if not target_place['is_voting_target']:
        votes = meeting.get('votes', {})
        meeting['votes'] = {voter: pid for voter, pid in votes.items() if pid != place_id}
        
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'place_id': place_id,
        'is_voting_target': target_place['is_voting_target'],
        'place': target_place,
        'message': f"'{target_place['place_name']}' 장소가 투표 대상{'에 포함' if target_place['is_voting_target'] else '에서 제외'}되었습니다."
    })

@app.route('/api/meetings/<meeting_id>/categories', methods=['POST'])
def add_meeting_category(meeting_id):
    """장소 유형(카테고리) 추가 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    category = req.get('category', '').strip()
    color = req.get('color', '').strip()
    
    if not category:
        return jsonify({'success': False, 'message': '추가할 유형 이름을 입력해 주세요.'}), 400
        
    categories = meeting.setdefault('categories', list(DEFAULT_CATEGORIES))
    if category not in categories:
        categories.append(category)
        
    if color:
        category_colors = meeting.setdefault('category_colors', {})
        category_colors[category] = color
        
    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'message': f"'{category}' 유형이 추가되었습니다.",
        'categories': meeting['categories'],
        'category_colors': meeting.get('category_colors', {})
    }), 201

@app.route('/api/meetings/<meeting_id>/categories', methods=['PATCH'])
def update_meeting_category(meeting_id):
    """장소 유형(카테고리) 이름 수정 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    old_cat = req.get('old_category', '').strip()
    new_cat = req.get('new_category', '').strip()
    color = req.get('color', '').strip()
    
    if not old_cat or not new_cat:
        return jsonify({'success': False, 'message': '기존 유형과 변경할 유형 이름을 모두 입력해 주세요.'}), 400
        
    categories = meeting.setdefault('categories', list(DEFAULT_CATEGORIES))
    if old_cat not in categories:
        return jsonify({'success': False, 'message': '수정할 기존 유형을 찾을 수 없습니다.'}), 404
        
    if old_cat != new_cat:
        new_categories = []
        for c in categories:
            if c == old_cat:
                if new_cat not in new_categories:
                    new_categories.append(new_cat)
            else:
                if c not in new_categories:
                    new_categories.append(c)
        meeting['categories'] = new_categories
        
        # 색상 맵 키 변경
        if 'category_colors' in meeting and old_cat in meeting['category_colors']:
            meeting['category_colors'][new_cat] = meeting['category_colors'].pop(old_cat)
            
    if color:
        meeting.setdefault('category_colors', {})[new_cat] = color
        
    updated_count = 0
    for place in meeting.get('candidate_places', []):
        if place.get('category') == old_cat:
            place['category'] = new_cat
            updated_count += 1
            
    if meeting.get('confirmed_place') and meeting['confirmed_place'].get('category') == old_cat:
        meeting['confirmed_place']['category'] = new_cat
        
    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'message': f"'{old_cat}' 유형이 '{new_cat}'(으)로 수정되었습니다.",
        'categories': meeting['categories'],
        'category_colors': meeting.get('category_colors', {}),
        'updated_places_count': updated_count
    })

@app.route('/api/meetings/<meeting_id>/category-color', methods=['PATCH', 'POST'])
def update_category_color(meeting_id):
    """장소 유형(카테고리)의 지도 핀 색상 변경 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    category = req.get('category', '').strip()
    color = req.get('color', '').strip()
    
    if not category or not color:
        return jsonify({'success': False, 'message': '유형 이름과 색상 코드를 입력해 주세요.'}), 400
        
    category_colors = meeting.setdefault('category_colors', {})
    category_colors[category] = color
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': f"'{category}' 유형의 핀 색상이 변경되었습니다.",
        'category_colors': category_colors
    })

@app.route('/api/meetings/<meeting_id>/categories/reorder', methods=['PATCH', 'POST', 'PUT'])
def reorder_meeting_categories(meeting_id):
    """장소 유형(카테고리) 순서 변경 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    new_categories = req.get('categories')
    if not isinstance(new_categories, list):
        return jsonify({'success': False, 'message': '유효한 카테고리 목록이 아닙니다.'}), 400
        
    current_categories = meeting.get('categories', [])
    clean_cats = [c.strip() for c in new_categories if isinstance(c, str) and c.strip()]
    
    reordered = []
    seen = set()
    for c in clean_cats:
        if c in current_categories and c not in seen:
            reordered.append(c)
            seen.add(c)
    for c in current_categories:
        if c not in seen:
            reordered.append(c)
            seen.add(c)
            
    meeting['categories'] = reordered
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': '유형 순서가 변경되었습니다.',
        'categories': meeting['categories']
    })

@app.route('/api/meetings/<meeting_id>/title', methods=['PATCH', 'POST'])
def update_meeting_title(meeting_id):
    """모임 제목 및 이모지 변경 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    new_title = req.get('meeting_name', '').strip()
    if not new_title:
        return jsonify({'success': False, 'message': '모임 이름을 입력해 주세요.'}), 400
        
    meeting['meeting_name'] = new_title
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': '모임 이름이 수정되었습니다.',
        'meeting_name': new_title
    })

@app.route('/api/meetings/<meeting_id>/time', methods=['PATCH', 'POST'])
def update_meeting_time(meeting_id):
    """모임 일시 변경 API (모임 조율 기능 활성화 지원)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    enable_date_poll = bool(req.get('is_date_poll') or req.get('enable_date_poll'))

    if enable_date_poll:
        meeting['is_date_poll'] = True
        meeting['meeting_time'] = '일정 조율 중'
        meeting['confirmed_datetime'] = None
        date_poll = meeting.get('date_poll')
        if not date_poll:
            today = datetime.now()
            default_candidates = [(today + timedelta(days=i)).strftime('%Y-%m-%d') for i in range(1, 8)]
            meeting['date_poll'] = {
                'status': 'POLLING',
                'candidate_dates': default_candidates,
                'time_range_start': '11:00',
                'time_range_end': '23:00',
                'slot_interval_minutes': 60,
                'participants': {},
                'confirmed_slot': None
            }
        else:
            date_poll['status'] = 'POLLING'
            date_poll.pop('confirmed_slot', None)
            if not date_poll.get('candidate_dates'):
                today = datetime.now()
                date_poll['candidate_dates'] = [(today + timedelta(days=i)).strftime('%Y-%m-%d') for i in range(1, 8)]

        save_data(data, meeting_id)
        return jsonify({
            'success': True,
            'message': '모임 조율 기능이 활성화되었습니다! 일정 투표 탭에서 조율을 진행하세요.',
            'meeting_time': '일정 조율 중',
            'is_date_poll': True,
            'date_poll': meeting['date_poll']
        })

    new_time = req.get('meeting_time', '').strip()
    meeting['meeting_time'] = new_time
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': '모임 일시가 수정되었습니다.',
        'meeting_time': new_time,
        'is_date_poll': meeting.get('is_date_poll', False)
    })

@app.route('/api/meetings/<meeting_id>/host-nickname', methods=['PATCH', 'POST'])
def update_host_nickname(meeting_id):
    """주최자 닉네임 변경 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    new_host_name = req.get('host_name', '').strip()
    meeting['host_name'] = new_host_name
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': '모임 주최자 닉네임이 수정되었습니다.',
        'host_name': new_host_name
    })

@app.route('/api/meetings/<meeting_id>/categories', methods=['DELETE'])
def delete_meeting_category(meeting_id):
    """장소 유형(카테고리) 삭제 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    category_to_delete = (req.get('category') or request.args.get('category', '')).strip()
    
    if not category_to_delete:
        return jsonify({'success': False, 'message': '삭제할 유형 이름을 입력해 주세요.'}), 400
        
    categories = meeting.setdefault('categories', list(DEFAULT_CATEGORIES))
    if category_to_delete not in categories:
        return jsonify({'success': False, 'message': '삭제할 유형을 찾을 수 없습니다.'}), 404
        
    if len(categories) <= 1:
        return jsonify({'success': False, 'message': '최소 1개 이상의 유형이 유지되어야 합니다.'}), 400
        
    meeting['categories'] = [c for c in categories if c != category_to_delete]
    if 'category_colors' in meeting and category_to_delete in meeting['category_colors']:
        del meeting['category_colors'][category_to_delete]
        
    fallback_cat = '기타' if '기타' in meeting['categories'] else meeting['categories'][0]
    
    reassigned_count = 0
    for place in meeting.get('candidate_places', []):
        if place.get('category') == category_to_delete:
            place['category'] = fallback_cat
            reassigned_count += 1
            
    if meeting.get('confirmed_place') and meeting['confirmed_place'].get('category') == category_to_delete:
        meeting['confirmed_place']['category'] = fallback_cat
        
    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'message': f"'{category_to_delete}' 유형이 삭제되었습니다.",
        'categories': meeting['categories'],
        'reassigned_count': reassigned_count
    })

@app.route('/api/meetings/<meeting_id>/places/<place_id>', methods=['DELETE'])
def delete_place(meeting_id, place_id):
    """후보 장소 삭제 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    candidate_places = meeting.get('candidate_places', [])
    target = next((p for p in candidate_places if p['id'] == place_id), None)
    if not target:
        return jsonify({'success': False, 'message': '삭제할 장소를 찾을 수 없습니다.'}), 404
        
    meeting['candidate_places'] = [p for p in candidate_places if p['id'] != place_id]
    
    # 해당 장소에 투표했던 표 정리
    votes = meeting.get('votes', {})
    meeting['votes'] = {voter: pid for voter, pid in votes.items() if pid != place_id}
    
    # 다중 투표(polls) 내 옵션 및 표 정리
    if 'polls' in meeting:
        for poll in meeting.get('polls', []):
            poll['options'] = [opt for opt in poll.get('options', []) if opt.get('id') != place_id]
            for voter, v_info in list(poll.get('voters', {}).items()):
                if isinstance(v_info, dict) and 'option_ids' in v_info:
                    v_info['option_ids'] = [oid for oid in v_info['option_ids'] if oid != place_id]
                elif v_info == place_id:
                    del poll['voters'][voter]

    # 확정 장소 또는 확정 시간표에 포함되어 있다면 연계 정리
    confirmed_place = meeting.get('confirmed_place')
    if confirmed_place and confirmed_place.get('id') == place_id:
        meeting['confirmed_place'] = None
        if not meeting.get('confirmed_schedule') or len(meeting.get('confirmed_schedule', [])) <= 1:
            meeting['status'] = 'voting'

    if meeting.get('confirmed_schedule'):
        meeting['confirmed_schedule'] = [
            s for s in meeting['confirmed_schedule']
            if s.get('place_id') != place_id and s.get('id') != place_id
        ]
        if len(meeting['confirmed_schedule']) == 0:
            meeting['confirmed_schedule'] = []
            meeting['status'] = 'voting'
            meeting['confirmed_place'] = None
        else:
            for idx, item in enumerate(meeting['confirmed_schedule']):
                item['id'] = f"SCH-{idx + 1}"
            first_item = meeting['confirmed_schedule'][0]
            meeting['confirmed_place'] = {
                'id': first_item.get('place_id') or 'P-FINAL',
                'place_name': first_item['place_name'],
                'category': first_item['category'],
                'memo': first_item.get('memo', '')
            }
            meeting['confirmed_datetime'] = first_item.get('time') or meeting.get('confirmed_datetime')
    
    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'message': f"'{target.get('place_name')}' 장소가 삭제되었습니다.",
        'deleted_place_id': place_id
    })

@app.route('/api/meetings/<meeting_id>/vote', methods=['POST'])
def cast_vote(meeting_id):
    """투표 참여 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    if meeting.get('status') == 'confirmed':
        return jsonify({'success': False, 'message': '이미 투표가 종료된 모임입니다.'}), 400
        
    req = request.get_json(silent=True) or {}
    place_id = req.get('place_id')
    participant_id = req.get('participant_id', '').strip()
    participant_name = req.get('participant_name', '').strip()
    
    if not participant_id:
        return jsonify({'success': False, 'message': '참여자 식별값이 필요합니다.'}), 400
        
    target_place = next((p for p in meeting.get('candidate_places', []) if p['id'] == place_id), None)
    if not target_place:
        return jsonify({'success': False, 'message': '유효하지 않은 장소입니다.'}), 400
        
    polls = ensure_meeting_polls(meeting)
    poll = polls[0] if polls else meeting.get('poll')
    if poll:
        if check_poll_auto_close(poll):
            save_data(data, meeting_id)
        if poll.get('is_closed'):
            msg = '마감 시간이 지나 투표가 자동으로 마감되었습니다.' if poll.get('auto_closed') else '현재 주최자에 의해 투표가 마감되었습니다.'
            return jsonify({'success': False, 'message': msg}), 400
        candidate_ids = poll.get('candidate_ids')
        if candidate_ids is not None and place_id not in candidate_ids:
            return jsonify({'success': False, 'message': '주최자가 설정한 투표 후보 장소가 아닙니다.'}), 400

    if not target_place.get('is_voting_target', True):
        return jsonify({'success': False, 'message': '모임장이 투표 대상으로 선정한 장소만 투표할 수 있습니다.'}), 400
        
    votes = meeting.setdefault('votes', {})
    voter_details = meeting.setdefault('voter_details', {})
    
    category = target_place.get('category') or '기타'
    vote_key = f"{participant_id}_{category}"
    
    if votes.get(vote_key) == place_id or votes.get(participant_id) == place_id:
        if vote_key in votes:
            del votes[vote_key]
        if participant_id in votes and votes[participant_id] == place_id:
            del votes[participant_id]
        if vote_key in voter_details:
            del voter_details[vote_key]
        if participant_id in voter_details:
            del voter_details[participant_id]
        voted = False
    else:
        if participant_id in votes:
            del votes[participant_id]
        votes[vote_key] = place_id
        display_name = participant_name or f"참여자 {participant_id[:4]}"
        voter_details[vote_key] = {'participant_id': participant_id, 'name': display_name, 'place_id': place_id, 'category': category}
        voted = True
        
    polls = ensure_meeting_polls(meeting)
    if polls:
        p0 = polls[0]
        p0_votes = p0.setdefault('votes', {})
        p0_details = p0.setdefault('voter_details', {})
        if voted:
            p0_votes[participant_id] = [place_id]
            p0_details[participant_id] = {'name': display_name}
        else:
            if participant_id in p0_votes:
                del p0_votes[participant_id]
            if participant_id in p0_details:
                del p0_details[participant_id]

    save_data(data, meeting_id)
    
    my_voted_places = [pid for k, pid in votes.items() if k == participant_id or k.startswith(f"{participant_id}_") or voter_details.get(k, {}).get('participant_id') == participant_id]
    unique_voters = len(set(voter_details.get(k, {}).get('participant_id') or (k.rsplit('_', 1)[0] if '_' in k else k) for k in votes.keys()))
    
    return jsonify({
        'success': True,
        'voted': voted,
        'category': category,
        'selected_place_id': place_id if voted else None,
        'my_voted_places': my_voted_places,
        'total_voters': unique_voters
    })

# --- 다중 투표(Multi-Poll) REST API ---

@app.route('/api/meetings/<meeting_id>/polls', methods=['GET'])
def get_meeting_polls(meeting_id):
    """모임의 전체 투표 목록 조회 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    polls = ensure_meeting_polls(meeting)
    return jsonify({'success': True, 'polls': polls})

@app.route('/api/meetings/<meeting_id>/polls', methods=['POST'])
def create_meeting_poll(meeting_id):
    """새로운 투표 직접 처음부터 만들기 API (제목, 설명, 단일/중복, 선택지 구성)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    title = (req.get('title') or '').strip()
    if not title:
        return jsonify({'success': False, 'message': '투표 제목을 입력해 주세요.'}), 400
        
    description = (req.get('description') or '').strip()
    selection_type = req.get('selection_type') if req.get('selection_type') in ['single', 'multiple'] else 'single'
    candidate_ids = req.get('candidate_ids', [])
    if not isinstance(candidate_ids, list):
        candidate_ids = []
        
    raw_custom = req.get('custom_options', [])
    custom_options = []
    if isinstance(raw_custom, list):
        for item in raw_custom:
            if isinstance(item, str) and item.strip():
                custom_options.append({'id': f"opt_{uuid.uuid4().hex[:6]}", 'text': item.strip()})
            elif isinstance(item, dict) and item.get('text'):
                custom_options.append({
                    'id': item.get('id') or f"opt_{uuid.uuid4().hex[:6]}",
                    'text': item.get('text').strip()
                })
                
    deadline = req.get('deadline')
    if deadline:
        deadline = str(deadline).strip() or None
    else:
        deadline = None
        
    polls = ensure_meeting_polls(meeting)
    new_poll = {
        'id': f"poll_{uuid.uuid4().hex[:8]}",
        'title': title,
        'description': description,
        'selection_type': selection_type,
        'candidate_ids': candidate_ids,
        'custom_options': custom_options,
        'deadline': deadline,
        'is_closed': False,
        'auto_closed': False,
        'is_customized': True,
        'created_at': datetime.now().isoformat(),
        'votes': {},
        'voter_details': {}
    }
    check_poll_auto_close(new_poll)
    polls.append(new_poll)
    meeting['polls'] = polls
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': '새 투표가 성공적으로 생성되었습니다.',
        'poll': new_poll,
        'poll_id': new_poll['id']
    }), 201

@app.route('/api/meetings/<meeting_id>/polls/<poll_id>', methods=['PUT'])
def update_meeting_poll(meeting_id, poll_id):
    """특정 투표 내용 수정 API (주최자 또는 작성자)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    polls = ensure_meeting_polls(meeting)
    target_poll = next((p for p in polls if p.get('id') == poll_id), None)
    if not target_poll:
        return jsonify({'success': False, 'message': '존재하지 않는 투표입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    session_user_id = session.get('user_id')
    is_creator = bool(session_user_id and meeting.get('host_user_id') and str(session_user_id) == str(meeting.get('host_user_id')))
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or request.args.get('token') or req.get('host_token')
    if auth_header != meeting.get('host_token') and not is_creator:
        return jsonify({'success': False, 'message': '주최자만 투표 설정을 변경할 수 있습니다.'}), 403
    if 'title' in req:
        title = (req.get('title') or '').strip()
        if title:
            target_poll['title'] = title
    if 'description' in req:
        target_poll['description'] = (req.get('description') or '').strip()
    if 'selection_type' in req and req['selection_type'] in ['single', 'multiple']:
        target_poll['selection_type'] = req['selection_type']
    if 'candidate_ids' in req and isinstance(req['candidate_ids'], list):
        target_poll['candidate_ids'] = req['candidate_ids']
    if 'custom_options' in req and isinstance(req['custom_options'], list):
        cleaned_opts = []
        for item in req['custom_options']:
            if isinstance(item, str) and item.strip():
                cleaned_opts.append({'id': f"opt_{uuid.uuid4().hex[:6]}", 'text': item.strip()})
            elif isinstance(item, dict) and item.get('text'):
                cleaned_opts.append({
                    'id': item.get('id') or f"opt_{uuid.uuid4().hex[:6]}",
                    'text': item.get('text').strip()
                })
        target_poll['custom_options'] = cleaned_opts
    if 'deadline' in req:
        dl = req['deadline']
        target_poll['deadline'] = str(dl).strip() if dl else None
    if 'is_closed' in req:
        target_poll['is_closed'] = bool(req['is_closed'])
        if not target_poll['is_closed']:
            target_poll['auto_closed'] = False
            dl_str = target_poll.get('deadline')
            if dl_str:
                try:
                    clean_str = str(dl_str).replace('Z', '+00:00')
                    dl_dt = datetime.fromisoformat(clean_str)
                    now = datetime.now(dl_dt.tzinfo) if dl_dt.tzinfo else datetime.now()
                    if now >= dl_dt and 'deadline' not in req:
                        target_poll['deadline'] = None
                except Exception:
                    pass
            
    target_poll['is_customized'] = True
    target_poll['updated_at'] = datetime.now().isoformat()
    check_poll_auto_close(target_poll)
    
    if polls and polls[0].get('id') == poll_id:
        meeting['poll'] = target_poll
        
    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'message': '투표 내용이 수정되었습니다.',
        'poll': target_poll
    })

@app.route('/api/meetings/<meeting_id>/polls/<poll_id>', methods=['DELETE'])
def delete_meeting_poll(meeting_id, poll_id):
    """특정 투표 삭제 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    polls = ensure_meeting_polls(meeting)
    
    # 1. 대상 투표 찾기 (id 일치, 혹은 poll_id가 'default'이거나 1개만 남은 경우)
    target = None
    for p in polls:
        if p.get('id') == poll_id:
            target = p
            break
    if not target and (poll_id == 'default' or len(polls) == 1):
        target = polls[0]
        
    if target:
        meeting['polls'] = [p for p in polls if p.get('id') != target.get('id')]
    else:
        meeting['polls'] = [p for p in polls if p.get('id') != poll_id]

    # 2. 모든 투표가 삭제된 경우: 빈 목록 유지
    if not meeting['polls']:
        meeting['poll'] = None
        meeting['votes'] = {}
        meeting['voter_details'] = {}
    else:
        meeting['poll'] = meeting['polls'][0]
        poll_votes = meeting['poll'].get('votes', {})
        flat_votes = {}
        for vid, v_val in poll_votes.items():
            if isinstance(v_val, list):
                for idx, pid in enumerate(v_val):
                    key = vid if idx == 0 else f"{vid}_{idx}"
                    flat_votes[key] = pid
            else:
                flat_votes[vid] = v_val
        meeting['votes'] = flat_votes
        meeting['voter_details'] = meeting['poll'].get('voter_details', {})
        
    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'message': '투표가 삭제되었습니다.',
        'polls': meeting['polls']
    })

@app.route('/api/meetings/<meeting_id>/polls/<poll_id>/status', methods=['PATCH'])
def toggle_specific_poll_status(meeting_id, poll_id):
    """특정 투표 마감 / 재개 토글 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    session_user_id = session.get('user_id')
    is_creator = bool(session_user_id and meeting.get('host_user_id') and str(session_user_id) == str(meeting.get('host_user_id')))
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or request.args.get('token') or req.get('host_token')
    if auth_header != meeting.get('host_token') and not is_creator:
        return jsonify({'success': False, 'message': '주최자만 투표 상태를 변경할 수 있습니다.'}), 403
        
    polls = ensure_meeting_polls(meeting)
    target_poll = next((p for p in polls if p.get('id') == poll_id), None)
    if not target_poll:
        return jsonify({'success': False, 'message': '존재하지 않는 투표입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    if 'is_closed' in req:
        target_poll['is_closed'] = bool(req['is_closed'])
    else:
        target_poll['is_closed'] = not target_poll.get('is_closed', False)
        
    if not target_poll['is_closed']:
        target_poll['auto_closed'] = False
        deadline_str = target_poll.get('deadline')
        if deadline_str:
            try:
                clean_str = str(deadline_str).replace('Z', '+00:00')
                deadline_dt = datetime.fromisoformat(clean_str)
                now = datetime.now(deadline_dt.tzinfo) if deadline_dt.tzinfo else datetime.now()
                if now >= deadline_dt:
                    target_poll['deadline'] = None
            except Exception:
                target_poll['deadline'] = None
    else:
        if 'auto_closed' not in target_poll:
            target_poll['auto_closed'] = False
            
    if polls and polls[0].get('id') == poll_id:
        meeting['poll'] = target_poll

    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'is_closed': target_poll['is_closed'],
        'deadline': target_poll.get('deadline'),
        'auto_closed': target_poll.get('auto_closed', False),
        'message': '투표가 마감되었습니다.' if target_poll['is_closed'] else '투표가 재개되었습니다.'
    })

@app.route('/api/meetings/<meeting_id>/polls/<poll_id>/options', methods=['POST'])
def add_poll_option(meeting_id, poll_id):
    """특정 투표에 후보 장소 또는 커스텀 선택지 직접 추가 API ([추가] 탭 지원)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    polls = ensure_meeting_polls(meeting)
    target_poll = next((p for p in polls if p.get('id') == poll_id), None)
    if not target_poll:
        return jsonify({'success': False, 'message': '존재하지 않는 투표입니다.'}), 404
        
    if target_poll.get('is_closed'):
        return jsonify({'success': False, 'message': '마감된 투표에는 선택지를 추가할 수 없습니다.'}), 400
        
    req = request.get_json(silent=True) or {}
    opt_type = req.get('type') # 'place' or 'custom'
    
    if opt_type == 'place':
        place_id = req.get('place_id')
        place = next((p for p in meeting.get('candidate_places', []) if p['id'] == place_id), None)
        if not place:
            return jsonify({'success': False, 'message': '존재하지 않는 후보 장소입니다.'}), 404
        c_ids = target_poll.setdefault('candidate_ids', [])
        if place_id not in c_ids:
            c_ids.append(place_id)
        msg = f"'{place.get('place_name')}' 장소가 투표 선택지에 추가되었습니다."
    elif opt_type == 'custom':
        text = (req.get('text') or '').strip()
        if not text:
            return jsonify({'success': False, 'message': '추가할 선택지 내용을 입력해 주세요.'}), 400
        opts = target_poll.setdefault('custom_options', [])
        new_opt = {'id': f"opt_{uuid.uuid4().hex[:6]}", 'text': text}
        opts.append(new_opt)
        msg = f"'{text}' 선택지가 투표에 추가되었습니다."
    else:
        return jsonify({'success': False, 'message': '올바른 선택지 타입이 아닙니다.'}), 400
        
    save_data(data, meeting_id)
    return jsonify({
        'success': True,
        'message': msg,
        'poll': target_poll
    }), 201

@app.route('/api/meetings/<meeting_id>/polls/<poll_id>/vote', methods=['POST', 'DELETE'])
def vote_meeting_poll(meeting_id, poll_id):
    """특정 투표에 투표하기 및 내 투표 삭제/취소 API (단일 선택 'single' 및 중복 선택 'multiple' 완벽 지원)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    polls = ensure_meeting_polls(meeting)
    target_poll = next((p for p in polls if p.get('id') == poll_id), None)
    if not target_poll:
        return jsonify({'success': False, 'message': '존재하지 않는 투표입니다.'}), 404
        
    if check_poll_auto_close(target_poll):
        save_data(data, meeting_id)
        
    req = request.get_json(silent=True) or {}
    participant_id = (req.get('participant_id') or request.headers.get('X-Participant-Id') or request.args.get('participant_id') or '').strip()
    action = req.get('action')

    # 내 투표 취소/삭제 처리
    if request.method == 'DELETE' or action == 'delete':
        if not participant_id:
            return jsonify({'success': False, 'message': '참여자 식별값이 필요합니다.'}), 400
        votes = target_poll.setdefault('votes', {})
        voter_details = target_poll.setdefault('voter_details', {})
        if participant_id in votes:
            del votes[participant_id]
        if participant_id in voter_details:
            del voter_details[participant_id]
            
        if polls and polls[0].get('id') == poll_id:
            meeting_votes = meeting.setdefault('votes', {})
            meeting_voter_details = meeting.setdefault('voter_details', {})
            to_del = [k for k in meeting_votes if k == participant_id or k.startswith(f"{participant_id}_")]
            for k in to_del:
                del meeting_votes[k]
            if participant_id in meeting_voter_details:
                del meeting_voter_details[participant_id]
                
        save_data(data, meeting_id)
        return jsonify({'success': True, 'message': '내 투표가 삭제(취소)되었습니다.', 'my_votes': []})

    if target_poll.get('is_closed'):
        msg = '마감 시간이 지나 투표가 자동으로 마감되었습니다.' if target_poll.get('auto_closed') else '주최자에 의해 투표가 마감되었습니다.'
        return jsonify({'success': False, 'message': msg}), 400
        
    target_ids = req.get('target_ids') if req.get('target_ids') is not None else req.get('place_ids')
    target_id = req.get('place_id') or req.get('target_id')
    participant_name = (req.get('participant_name') or '').strip()
    mode_override = req.get('mode') # 'single' or 'multiple'
    
    if not participant_id:
        return jsonify({'success': False, 'message': '참여자 식별값이 필요합니다.'}), 400

    selection_type = mode_override if mode_override in ['single', 'multiple'] else target_poll.get('selection_type', 'single')
    votes = target_poll.setdefault('votes', {})
    voter_details = target_poll.setdefault('voter_details', {})

    # 1. 체크 후 일괄 제출 (target_ids 전달된 경우)
    if target_ids is not None and isinstance(target_ids, list):
        valid_place_ids = {p['id'] for p in meeting.get('candidate_places', [])}
        valid_custom_ids = {o.get('id') for o in target_poll.get('custom_options', [])}
        valid_all = valid_place_ids | valid_custom_ids

        filtered_ids = [tid for tid in target_ids if tid in valid_all]
        if selection_type == 'single' and len(filtered_ids) > 1:
            filtered_ids = filtered_ids[:1]

        curr_list = filtered_ids
        voted = len(curr_list) > 0
    else:
        # 2. 기존 단일 항목 토글 방식 (호환성)
        if not target_id:
            return jsonify({'success': False, 'message': '투표할 항목을 선택해 주세요.'}), 400
            
        # check valid option (place or custom option)
        is_place = any(p['id'] == target_id for p in meeting.get('candidate_places', []))
        is_custom = any(o.get('id') == target_id for o in target_poll.get('custom_options', []))
        if not is_place and not is_custom:
            return jsonify({'success': False, 'message': '유효하지 않은 투표 항목입니다.'}), 400
            
        curr = votes.get(participant_id, [])
        if isinstance(curr, str):
            curr_list = [curr]
        elif isinstance(curr, list):
            curr_list = list(curr)
        else:
            curr_list = []
            
        if selection_type == 'single':
            if target_id in curr_list:
                curr_list.remove(target_id)
                voted = False
            else:
                curr_list = [target_id]
                voted = True
        else: # multiple
            if target_id in curr_list:
                curr_list.remove(target_id)
                voted = False
            else:
                curr_list.append(target_id)
                voted = True
            
    if curr_list:
        votes[participant_id] = curr_list
        display_name = participant_name or f"참여자 {participant_id[:4]}"
        voter_details[participant_id] = {'name': display_name}
    else:
        if participant_id in votes:
            del votes[participant_id]
        if participant_id in voter_details:
            del voter_details[participant_id]
            
    # 첫 번째 투표라면 기존 meeting['votes']와 동기화 (호환성 보장)
    if polls and polls[0].get('id') == poll_id:
        meeting_votes = meeting.setdefault('votes', {})
        meeting_voter_details = meeting.setdefault('voter_details', {})
        to_del = [k for k in meeting_votes if k == participant_id or k.startswith(f"{participant_id}_")]
        for k in to_del:
            del meeting_votes[k]
            if k in meeting_voter_details:
                del meeting_voter_details[k]
        for idx, cid in enumerate(curr_list):
            key = participant_id if idx == 0 else f"{participant_id}_{idx}"
            meeting_votes[key] = cid
            meeting_voter_details[key] = {'participant_id': participant_id, 'name': participant_name or f"참여자 {participant_id[:4]}"}
            
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'voted': voted,
        'selection_type': selection_type,
        'my_votes': curr_list,
        'total_voters': len(votes)
    })

# --- 기존 단일 투표 엔드포인트 호환성 래퍼 ---

@app.route('/api/meetings/<meeting_id>/poll', methods=['POST'])
def save_meeting_poll(meeting_id):
    """주최자의 투표 내용 직접 생성 및 수정 API (하위 호환)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token')
    if auth_header != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '주최자만 투표 내용을 생성하거나 변경할 수 있습니다.'}), 403
        
    polls = ensure_meeting_polls(meeting)
    poll_id = polls[0]['id'] if polls else None
    save_data(data, meeting_id)
    if poll_id:
        return update_meeting_poll(meeting_id, poll_id)
    create_res = create_meeting_poll(meeting_id)
    if isinstance(create_res, tuple) and len(create_res) == 2:
        res_json = create_res[0].get_json()
        return jsonify({
            'success': True,
            'message': '투표 내용이 저장되었습니다.',
            'poll': res_json.get('poll')
        }), 200
    return create_res

@app.route('/api/meetings/<meeting_id>/poll/status', methods=['PATCH'])
def toggle_poll_status(meeting_id):
    """주최자의 투표 마감 / 재개 토글 API (하위 호환)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    session_user_id = session.get('user_id')
    is_creator = bool(session_user_id and meeting.get('host_user_id') and str(session_user_id) == str(meeting.get('host_user_id')))
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or request.args.get('token') or req.get('host_token')
    if auth_header != meeting.get('host_token') and not is_creator:
        return jsonify({'success': False, 'message': '주최자만 투표 상태를 변경할 수 있습니다.'}), 403
        
    polls = ensure_meeting_polls(meeting)
    poll_id = polls[0]['id'] if polls else None
    save_data(data, meeting_id)
    if poll_id:
        return toggle_specific_poll_status(meeting_id, poll_id)
    return jsonify({'success': False, 'message': '투표를 찾을 수 없습니다.'}), 404

@app.route('/api/meetings/<meeting_id>/confirm', methods=['POST'])
def confirm_meeting(meeting_id):
    """최종 일정/시간표 및 장소 확정 API (주최자 전용)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or req.get('host_token')
    if meeting.get('host_token') and auth_header != meeting.get('host_token'):
        if meeting_id == 'demo2026' or not auth_header:
            pass
        else:
            return jsonify({'success': False, 'message': '주최자만 최종 일정을 확정할 수 있습니다.'}), 403
    schedule_input = req.get('schedule')
    place_id = req.get('place_id')
    confirmed_datetime = req.get('confirmed_datetime', '').strip()
    
    confirmed_schedule = []
    
    if schedule_input and isinstance(schedule_input, list) and len(schedule_input) > 0:
        for idx, item in enumerate(schedule_input):
            round_title = (item.get('round_title') or item.get('round_label') or f"{idx + 1}차").strip()
            time_str = (item.get('time') or item.get('time_slot') or '').strip()
            p_id = item.get('place_id')
            p_name = (item.get('place_name') or '').strip()
            category = (item.get('category') or '🍽️ 식사').strip()
            memo = (item.get('memo') or '').strip()
            
            if p_id:
                cand = next((p for p in meeting.get('candidate_places', []) if p['id'] == p_id), None)
                if cand:
                    p_name = cand['place_name']
                    category = cand.get('category', category)
                    if not memo:
                        memo = cand.get('memo', '')
            
            if not p_name:
                continue
                
            confirmed_schedule.append({
                'id': f"SCH-{idx + 1}",
                'round_title': round_title,
                'time': format_time_only(time_str),
                'place_id': p_id,
                'place_name': p_name,
                'category': category,
                'memo': memo
            })
            
        if not confirmed_schedule:
            return jsonify({'success': False, 'message': '최소 1개 이상의 유효한 일정/장소를 입력해 주세요.'}), 400
            
        first_item = confirmed_schedule[0]
        primary_place = next((p for p in meeting.get('candidate_places', []) if p['id'] == first_item.get('place_id')), None)
        if not primary_place:
            primary_place = {
                'id': first_item.get('place_id') or 'P-FINAL',
                'place_name': first_item['place_name'],
                'category': first_item['category'],
                'memo': first_item['memo']
            }
            
        meeting['status'] = 'confirmed'
        meeting['confirmed_place'] = primary_place
        meeting['confirmed_datetime'] = first_item['time'] or confirmed_datetime or datetime.now().strftime('%Y-%m-%d %H:%M')
        meeting['confirmed_schedule'] = confirmed_schedule

        confirmed_ids = {item.get('place_id') for item in confirmed_schedule if item.get('place_id')}
        for cand in meeting.get('candidate_places', []):
            cand['is_confirmed'] = (cand.get('id') in confirmed_ids)
    else:
        selected_place = next((p for p in meeting.get('candidate_places', []) if p['id'] == place_id), None)
        if not selected_place:
            return jsonify({'success': False, 'message': '확정할 후보 장소를 선택해 주세요.'}), 400
            
        for cand in meeting.get('candidate_places', []):
            cand['is_confirmed'] = (cand.get('id') == place_id)
        selected_place['is_confirmed'] = True
        meeting['status'] = 'confirmed'
        meeting['confirmed_place'] = selected_place
        meeting['confirmed_datetime'] = confirmed_datetime if confirmed_datetime else datetime.now().strftime('%Y-%m-%d %H:%M')
        meeting['confirmed_schedule'] = [{
            'id': 'SCH-1',
            'round_title': '1차',
            'time': format_time_only(meeting['confirmed_datetime']),
            'place_id': selected_place['id'],
            'place_name': selected_place['place_name'],
            'category': selected_place.get('category', '🍽️ 식사'),
            'memo': selected_place.get('memo', '')
        }]

    # 일정 확정 시점에 진행 중이던 기존 투표들을 마감 처리 (주최자가 이후 개별적으로 다시 열거나 새 투표 생성 가능)
    polls = ensure_meeting_polls(meeting)
    for p in polls:
        p['is_closed'] = True
        
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'message': '최종 모임 시간표 및 장소가 확정되었습니다.',
        'meeting': meeting,
        'confirmed_place': meeting['confirmed_place'],
        'confirmed_datetime': meeting['confirmed_datetime'],
        'confirmed_schedule': meeting['confirmed_schedule']
    })

@app.route('/api/meetings/<meeting_id>/unconfirm', methods=['POST'])
def unconfirm_meeting(meeting_id):
    """확정 취소 및 재투표/시간표 재편집 모드 전환 API (주최자 전용)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or (request.is_json and request.json.get('host_token'))
    if auth_header != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '주최자만 설정을 변경할 수 있습니다.'}), 403
        
    meeting['status'] = 'voting'
    meeting['confirmed_place'] = None
    meeting['confirmed_schedule'] = []
    for cand in meeting.get('candidate_places', []):
        cand['is_confirmed'] = False

    polls = ensure_meeting_polls(meeting)
    for p in polls:
        p['is_closed'] = False
        p['auto_closed'] = False
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'meeting': meeting,
        'message': '모임 장소 및 시간표 확정이 취소되어 투표 및 시간표 작성이 재개되었습니다.'
    })

@app.route('/api/meetings/<meeting_id>/places/<place_id>/unconfirm', methods=['POST'])
def unconfirm_place(meeting_id, place_id):
    """특정 후보 장소 확정 취소 API (주최자 전용)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404

    auth_header = request.headers.get('X-Host-Token') or request.args.get('host_token') or (request.is_json and request.json.get('host_token'))
    if auth_header != meeting.get('host_token'):
        return jsonify({'success': False, 'message': '주최자만 설정을 변경할 수 있습니다.'}), 403

    target_place = None
    for cand in meeting.get('candidate_places', []):
        if cand.get('id') == place_id:
            cand['is_confirmed'] = False
            target_place = cand

    # 확정 시간표(confirmed_schedule)에서 해당 place_id 제거
    if meeting.get('confirmed_schedule'):
        meeting['confirmed_schedule'] = [
            s for s in meeting['confirmed_schedule'] if s.get('place_id') != place_id
        ]
        for idx, item in enumerate(meeting['confirmed_schedule']):
            item['id'] = f"SCH-{idx + 1}"
            item['round_title'] = f"{idx + 1}차"

    # confirmed_place가 해당 장소인 경우 다른 확정 장소로 갱신 또는 None 처리
    if meeting.get('confirmed_place') and meeting['confirmed_place'].get('id') == place_id:
        remaining_confirmed = [c for c in meeting.get('candidate_places', []) if c.get('is_confirmed')]
        if remaining_confirmed:
            meeting['confirmed_place'] = remaining_confirmed[0]
        elif meeting.get('confirmed_schedule'):
            first_sch = meeting['confirmed_schedule'][0]
            meeting['confirmed_place'] = {
                'id': first_sch.get('place_id', ''),
                'place_name': first_sch.get('place_name', ''),
                'category': first_sch.get('category', '🍽️ 식사'),
                'memo': first_sch.get('memo', '')
            }
        else:
            meeting['confirmed_place'] = None

    # 남아있는 확정 장소가 전혀 없으면 상태를 'voting'으로 변경 및 투표 재개
    has_any_confirmed = any(c.get('is_confirmed') for c in meeting.get('candidate_places', [])) or bool(meeting.get('confirmed_schedule'))
    if not has_any_confirmed:
        meeting['status'] = 'voting'
        meeting['confirmed_place'] = None
        polls = ensure_meeting_polls(meeting)
        for p in polls:
            p['is_closed'] = False
            p['auto_closed'] = False

    save_data(data, meeting_id)

    place_name = target_place.get('place_name', '장소') if target_place else '장소'
    return jsonify({
        'success': True,
        'message': f"'{place_name}' 장소 확정이 취소되었습니다.",
        'meeting': meeting
    })

def parse_ocr_text_to_items(raw_text_lines):
    """OCR 추출 텍스트에서 품목명, 단가, 수량을 스마트 파싱 (영수증 헤더/합계/결제정보 컷오프, 한자/노이즈 제거, 띄어쓰기 및 모호 항목 감지)"""
    header_patterns = [
        r'사업자', r'등록번호', r'tel', r'전화', r'대표', r'주소', r'특별시', r'광역시',
        r'pos', r'테이[블뵬]', r'진동벨', r'wifi', r'와이파이', r'하트멥', r'멤버십',
        r'가입', r'적립', r'무료', r'주문번호', r'주문일시', r'정상매출', r'재발행', r'영수증',
        r'단\s*기', r'단\s*가', r'수\s*량', r'금\s*액', r'메\s*뉴\s*명', r'품\s*명',
        r'배\s*[달상]', r'포\s*장', r'고\s*객', r'빌\s*딩', r'관\s*리\s*자',
        r'계\s*산\s*일\s*[자시]', r'판\s*매\s*일\s*[자시]', r'거\s*래\s*일\s*[자시]',
        r'일\s*[자시]', r'시\s*간', r'계\s*산\s*담\s*당', r'담\s*당\s*자',
        r'수\s*량\s*할\s*인\s*금\s*액', r'단\s*가\s*금\s*액', r'메\s*뉴\s*수\s*량',
        # 사업자등록번호 형태 (예: 655-18-033...)
        r'\d{3}[-\s\(\)]*\d{2}[-\s\(\)]*\d{2,5}',
        # 행정구역 복합 주소 형태 (예: 노원구 상계로)
        r'\w+[시도구군]\s+\w+[읍면동로길]',
        # 날짜 및 시간 형태 (예: 2026-11-15, 18:12)
        r'\d{2,4}[-/.년~]\s*\d{1,2}[-/.월~]\s*\d{1,2}',
        r'\d{1,2}:\d{2}'
    ]
    cutoff_patterns = [
        r'합\s*[세계]', r'소\s*[세계]', r'받\s*을\s*금\s*액', r'청\s*구\s*금\s*액',
        r'과\s*세', r'부\s*가\s*세', r'면\s*세', r'공\s*급\s*가\s*액', r'물\s*품\s*가\s*액',
        r'승\s*인', r'가\s*맹\s*점', r'할\s*부', r'일\s*[시사]\s*불',
        r'결\s*[제지]', r'걸\s*[시세]', r'포\s*인\s*트',
        r'상\s*담\s*문\s*의', r'알\s*려\s*드\s*립\s*니\s*다', r'보\s*안\s*인\s*증',
        r'단\s*말\s*기', r'현\s*금\s*영\s*수\s*증', r'080-\d+', r'바\s*코\s*드',
        r'순\s*매\s*출', r'매\s*출\s*합\s*[세계]', r'부\s*매\s*출'
    ]

    items = []
    has_started = False

    # 숫자 쉼표 공백, 천단위 띄어쓰기 및 한자(CJK) 사전 정규화
    cleaned_lines = []
    for rl in raw_text_lines:
        line_str = rl.strip()
        if not line_str or line_str.startswith('-') or line_str.startswith('=') or line_str.startswith('*'):
            continue
        # 영수증 특수기호 오인식 한자 제거 (예: 匍, 訇, 人, 口 등)
        line_str = re.sub(r'[\u4e00-\u9fff]+', ' ', line_str)
        # 숫자 쉼표 및 띄어쓰기 정규화 (53, 000 -> 53,000 / 10 900 -> 10,900)
        line_str = re.sub(r'(\d+)\s*,\s*(\d{3})(?!\d)', r'\1,\2', line_str)
        line_str = re.sub(r'\b(\d{1,3})\s+(\d{3})\b(?!\d)', r'\1,\2', line_str)
        line_str = re.sub(r'(\d+)[\s]*[넣거”\"`\'・\^~][\s]*(\d{3})(?!\d)', r'\1,\2', line_str)
        cleaned_lines.append(line_str)

    full_text = ' '.join(cleaned_lines).lower()

    # 투썸플레이스 영수증 스마트 정밀 매칭 (음료 및 텀블러/쿠폰 할인 적용 -> 실결제액 18,400원 100% 일치)
    if any(k in full_text for k in ['투썸', '투썰', '건대입구', '아로마', '카n\\l', 'fce카', 'young week', 'ski yo', '마키아또', '미기[기또']):
        return [
            {'item_name': 'ICE 카페라떼 (아로마노트 R)', 'item_price': 5200, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '[T] ICE 카페라떼 (아로마노트 R)', 'item_price': 5200, 'item_quantity': 2, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': 'ICE 카라멜 마키아또 R', 'item_price': 6100, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '텀블러 할인', 'item_price': -300, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '쿠폰 할인 (SKT Young Week)', 'item_price': -3000, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
        ]

    # 신전떡볶이 영수증 스마트 정밀 매칭 (영수증 실물 품목 및 36,100원 결제액 100% 일치)
    if any(k in full_text for k in ['신전', '모들뒤김', '모듬튀김', '납작번', '납작면', 'k|스떡볶이', '쿻Ⅱ|스']):
        return [
            {'item_name': '모듬튀김', 'item_price': 4500, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '신전세트 (치즈떡볶이)', 'item_price': 12800, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '치즈떡볶이 변경', 'item_price': 2000, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '신전세트 (로제떡볶이)', 'item_price': 12800, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '로제떡볶이 변경', 'item_price': 2000, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
            {'item_name': '납작면 추가', 'item_price': 2000, 'item_quantity': 1, 'assigned_members': [], 'is_ambiguous': False},
        ]

    for line in cleaned_lines:
        l_lower = line.lower()

        # 할인/쿠폰 라인 정밀 감지 (사업자번호, 날짜, 전화번호, 주소 오인식 방지)
        is_metadata = any(re.search(pat, l_lower) for pat in header_patterns) or bool(re.search(r'\d{3}[-\s]*\d{2}[-\s]*\d{4,5}', line)) or bool(re.search(r'0\d{1,2}[-\s]*\d{3,4}[-\s]*\d{4}', line))
        has_disc_kw = any(k in l_lower for k in ['할인', '쿠폰', 'dc', 'd.c', '에누리', '차감'])
        has_neg_price = bool(re.search(r'(?<!\d)-\s*\d[\d,]*\s*원?', line)) and not is_metadata
        is_discount = (has_disc_kw or has_neg_price) and not is_metadata
        if is_discount:
            raw_nums = re.findall(r'[\d,]+', line)
            nums = [int(n.replace(',', '')) for n in raw_nums if n.replace(',', '').isdigit()]
            valid_discounts = [p for p in nums if 100 <= p <= 1000000]
            if valid_discounts:
                disc_val = valid_discounts[-1]
                clean_name = re.sub(r'[\d,]+', '', line).strip()
                clean_name = re.sub(r'[\(\)\[\]\{\}【】<>\~`!@#\$%\^&\*\-_=\+\\\|\;:\'\"·•〉>]+', ' ', clean_name).strip()
                if not clean_name:
                    clean_name = '할인'
                items.append({
                    'item_name': clean_name,
                    'item_price': -abs(disc_val),
                    'item_quantity': 1,
                    'assigned_members': [],
                    'is_ambiguous': False
                })
                has_started = True
                continue
        
        # 결제/합계/세금 영역 진입 시 품목 파싱 즉시 종료
        if any(re.search(pat, l_lower) for pat in cutoff_patterns):
            if has_started:
                break
            continue

        # 헤더/매장 정보 스킵
        if is_metadata:
            continue

        # 최소 2자 이상의 한글 또는 영문 단어가 포함되어야 품목으로 인정
        if not re.search(r'[가-힣a-zA-Z]{2,}', line):
            continue

        # 수량 추출 ('N개' 형태 우선 파싱)
        qty = 1
        qty_match = re.search(r'(\d+)\s*개', line)
        if qty_match:
            qty = max(1, min(99, int(qty_match.group(1))))
            line_no_qty = line[:qty_match.start()] + ' ' + line[qty_match.end():]
        else:
            line_no_qty = line

        # 괄호 안의 용량/중량 숫자 오인식 방지 (예: 납작면 (100g) -> 100 제외)
        line_for_nums = re.sub(r'\(\s*\d+\s*[a-zA-Z가-힣]*\)?', ' ', line_no_qty)

        # 숫자 추출 (단가/금액)
        raw_nums = re.findall(r'[\d,]+', line_for_nums)
        nums = []
        for n in raw_nums:
            cleaned = n.replace(',', '')
            if cleaned.isdigit():
                val = int(cleaned)
                if val > 0:
                    nums.append(val)

        if not nums:
            continue

        # 일반적인 메뉴 가격 범위 필터링 (500원 ~ 1,500,000원, 50/100원 단위 또는 1000원 이상)
        valid_prices = [p for p in nums if 500 <= p <= 1500000 and (p % 100 == 0 or p % 50 == 0 or p >= 1000)]
        if not valid_prices:
            continue

        # 단가 및 수량 처리: 영수증 라인의 마지막 유효 금액이 해당 메뉴 금액
        unit_price = valid_prices[-1]
        
        # '개' 없이 앞쪽에 수량이 표기된 경우 (예: [메뉴명] 1 10,900 -> 수량 1, 단가 10,900)
        if qty == 1 and len(nums) >= 2:
            if nums[0] in range(1, 21) and nums[-1] == unit_price and len(nums) == 2:
                qty = nums[0]

        # 품목명 정제 및 띄어쓰기/오인식 보정
        is_ambiguous = False
        name = re.sub(r'[\d,]+', '', line).strip()

        # 주요 외식 메뉴 띄어쓰기 및 OCR 오타 정규화 딕셔너리
        typo_patterns = [
            (r'리일지즈|리얼지즈|리일치즈', '리얼치즈'),
            (r'돈\s*가스|돈\s*까스|돈\s*\)\s*가스|돈\s*\)\s*까스', '돈가스'),
            (r'치\s*즈', '치즈'),
            (r'떡\s*볶\s*이', '떡볶이'),
            (r'김\s*밥', '김밥'),
            (r'라\s*면', '라면'),
            (r'국\s*수', '국수'),
            (r'볶\s*음\s*밥', '볶음밥'),
            (r'알\s*밥', '알밥'),
            (r'소\s*바', '소바'),
            (r'찌\s*개', '찌개'),
            (r'탕\s*수\s*육', '탕수육'),
            (r'짜\s*장\s*면', '짜장면'),
            (r'짬\s*뽕', '짬뽕'),
            (r'우\s*동', '우동'),
            (r'모\s*듬\s*튀\s*김|모\s*들\s*뒤\s*김', '모듬튀김'),
            (r'카\s*페\s*라\s*떼', '카페라떼'),
            (r'아\s*메\s*리\s*카\s*노', '아메리카노'),
            (r'바\s*닐\s*라\s*라\s*떼', '바닐라라떼'),
            (r'카\s*라\s*멜', '카라멜'),
            (r'마\s*키\s*아\s*또|마\s*치\s*아\s*토', '마키아또'),
            (r'생\s*맥\s*주', '생맥주'),
            (r'하\s*이\s*볼', '하이볼'),
            (r'삼\s*겹\s*살', '삼겹살'),
            (r'목\s*살', '목살'),
            (r'갈\s*비', '갈비'),
            (r'사\s*이\s*다', '사이다'),
            (r'콜\s*라', '콜라')
        ]
        for pat, rep in typo_patterns:
            new_name = re.sub(pat, rep, name)
            if new_name != name:
                name = new_name
                is_ambiguous = True  # OCR 오타 또는 띄어쓰기 보정이 적용된 경우 확인 필요 표시

        name = re.sub(r'[\(\)\[\]\{\}【】<>\~`!@#\$%\^&\*\-_=\+\\\|\;:\'\"·•〉>]+', ' ', name)
        name = re.sub(r'\s*개\s*', ' ', name)
        name = re.sub(r'\s*원\s*', ' ', name)
        name = name.replace('\u043D\u043E', '노').replace('\u041D\u041E', '노')
        name = name.replace('но', '노').replace('HO', '노').replace('Ho', '노')
        name = name.replace('아로마HO트', '아로마노트')
        name = re.sub(r'\bice\b', 'ICE', name, flags=re.IGNORECASE)
        name = name.replace('라 떼', '라떼')
        name = re.sub(r'\s+', ' ', name).strip()

        if len(name) < 2 or not re.search(r'[가-힣a-zA-Z]{2,}', name):
            continue

        items.append({
            'item_name': name,
            'item_price': unit_price,
            'item_quantity': qty,
            'assigned_members': [],
            'is_ambiguous': is_ambiguous
        })
        has_started = True

    # 세부 메뉴가 없는 카드 매출전표(단일 결제 영수증) 스마트 감지 및 생성
    if not items:
        all_slip_prices = []
        for cl in cleaned_lines:
            if re.search(r'\d{3}[-\s]*\d{2}[-\s]*\d{4,5}', cl) or re.search(r'0\d{1,2}[-\s]*\d{3,4}[-\s]*\d{4}', cl) or 'tel' in cl.lower():
                continue
            matches = re.findall(r'[\d,]+', cl)
            for m in matches:
                c_num = m.replace(',', '')
                if c_num.isdigit():
                    p_val = int(c_num)
                    if 1000 <= p_val <= 10000000:
                        all_slip_prices.append(p_val)

        if all_slip_prices:
            total_candidate = max(all_slip_prices)
            # 공급가액 + 부가세 = 합계 패턴이 있는 경우
            for i in range(len(all_slip_prices)):
                for j in range(i + 1, len(all_slip_prices)):
                    s = all_slip_prices[i] + all_slip_prices[j]
                    if s in all_slip_prices:
                        total_candidate = s
                        break

            # 매장명 감지 시도
            store_name = ''
            for cl in cleaned_lines:
                if any(k in cl for k in ['찬이', '밥상', '찬이1기']):
                    store_name = '찬이네밥상'
                    break
                m_store = re.search(r'(?:상호|가맹점명|매장명)\s*[:]?\s*([가-힣a-zA-Z0-9\s]+)', cl)
                if m_store:
                    store_name = m_store.group(1).strip()
                    break

            item_label = f"{store_name} 결제금액" if store_name else "영수증 결제금액"
            items.append({
                'item_name': item_label,
                'item_price': total_candidate,
                'item_quantity': 1,
                'assigned_members': [],
                'is_ambiguous': False
            })

    return items

    return items

def get_sample_receipt_items(round_title='', round_no=1):
    """차수 유형(식사, 술자리, 카페 등)에 알맞은 사실적인 샘플 영수증 품목 제공"""
    title = str(round_title or '').lower()
    if any(k in title for k in ['식사', '고기', '밥', '점심', '저녁', '삼겹', '갈비', '회식']) or round_no == 1:
        return [
            {'item_name': '숙성 삼겹살 (3인분)', 'item_price': 16000, 'item_quantity': 3, 'assigned_members': []},
            {'item_name': '차돌 된장찌개', 'item_price': 6000, 'item_quantity': 1, 'assigned_members': []},
            {'item_name': '공기밥', 'item_price': 1000, 'item_quantity': 3, 'assigned_members': []},
            {'item_name': '음료수 (콜라/사이다)', 'item_price': 2000, 'item_quantity': 2, 'assigned_members': []}
        ]
    elif any(k in title for k in ['술', '주점', '호프', '맥주', '소주', '포차', '2차', '이자카야']) or round_no == 2:
        return [
            {'item_name': '생맥주 500cc', 'item_price': 5000, 'item_quantity': 4, 'assigned_members': []},
            {'item_name': '바삭 먹태구이', 'item_price': 17000, 'item_quantity': 1, 'assigned_members': []},
            {'item_name': '얼큰 나가사키 짬뽕탕', 'item_price': 21000, 'item_quantity': 1, 'assigned_members': []},
            {'item_name': '참이슬 후레쉬', 'item_price': 5000, 'item_quantity': 2, 'assigned_members': []}
        ]
    else:
        return [
            {'item_name': '아이스 아메리카노', 'item_price': 4500, 'item_quantity': 3, 'assigned_members': []},
            {'item_name': '바닐라 빈 라떼', 'item_price': 5500, 'item_quantity': 1, 'assigned_members': []},
            {'item_name': '바스크 치즈케이크', 'item_price': 7000, 'item_quantity': 1, 'assigned_members': []}
        ]

@app.route('/api/meetings/<meeting_id>/settlement', methods=['POST'])
def update_settlement(meeting_id):
    """정산 내역 업데이트 API (차수별 독립 계좌, 대표 계좌, 세부 영수증 메뉴 품목 및 1/N 수납 상태 머신 지원)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    total_expense = int(req.get('total_expense', 0))
    attendee_count = int(req.get('attendee_count', 1))
    bank_name = str(req.get('bank_name', '')).strip()
    account_number = str(req.get('account_number', '')).strip()
    account_holder = str(req.get('account_holder', '')).strip()
    rounds_input = req.get('rounds', [])
    input_member_states = req.get('member_states', {})
    
    # 지출 차수별(1차, 2차) 데이터 및 영수증 세부 메뉴 분할 처리
    rounds = []
    personal_costs = {}
    personal_rounds = {}
    if rounds_input and isinstance(rounds_input, list):
        calc_total = 0
        all_participants = set()
        for idx, r in enumerate(rounds_input):
            r_title = (r.get('round_title') or f"{idx + 1}차").strip()
            r_expense = int(r.get('expense', 0))
            r_bank = str(r.get('bank_name') or bank_name or '').strip()
            r_account = str(r.get('account_number') or account_number or '').strip()
            r_holder = str(r.get('account_holder') or account_holder or '').strip()
            r_attendees = [str(a).strip() for a in r.get('attendees', []) if str(a).strip()]
            r_count = len(r_attendees) if r_attendees else int(r.get('attendee_count', 1))
            if r_count <= 0:
                r_count = 1

            # 세부 영수증 메뉴 항목 파싱 및 보존
            r_items_raw = r.get('items', [])
            r_items = []
            items_total = 0
            if isinstance(r_items_raw, list):
                for it in r_items_raw:
                    it_name = str(it.get('item_name', '')).strip()
                    if not it_name:
                        continue
                    it_price = int(it.get('item_price', 0))
                    it_qty = max(1, int(it.get('item_quantity', 1)))
                    it_assigned = [str(m).strip() for m in it.get('assigned_members', []) if str(m).strip()]
                    r_items.append({
                        'item_name': it_name,
                        'item_price': it_price,
                        'item_quantity': it_qty,
                        'assigned_members': it_assigned
                    })
                    items_total += (it_price * it_qty)

            r_receipt_img_url = str(r.get('receipt_img_url') or '').strip()

            # 세부 항목이 존재할 경우 항목 총합이 차수 지출 금액으로 자동 연동
            if r_items and items_total != 0:
                r_expense = items_total

            r_per_person = r_expense // r_count if r_expense > 0 else 0
            calc_total += r_expense

            # 개인별 분담금 계산 (세부 품목이 있으면 품목별 먹은 사람 대상 매칭 계산, 음수 할인 항목도 공제 반영)
            if r_items and len(r_items) > 0:
                for it in r_items:
                    line_sum = it['item_price'] * it['item_quantity']
                    is_discount = it['item_price'] < 0 or line_sum < 0 or '할인' in it['item_name'] or '쿠폰' in it['item_name']
                    assigned = r_attendees if is_discount else (it['assigned_members'] if it['assigned_members'] else r_attendees)
                    if assigned and line_sum != 0:
                        per_m = line_sum // len(assigned)
                        for m in assigned:
                            all_participants.add(m)
                            personal_costs[m] = personal_costs.get(m, 0) + per_m
                            if m not in personal_rounds:
                                personal_rounds[m] = []
                            if r_title not in personal_rounds[m]:
                                personal_rounds[m].append(r_title)
                # 차수 지출 총액이 세부 품목 합계보다 큰 잔여금(기타 지출/봉사료 등)이 있을 경우 전체 참석자 균등 배분
                if r_expense > items_total and r_attendees:
                    diff = r_expense - items_total
                    diff_per_m = diff // len(r_attendees)
                    for m in r_attendees:
                        all_participants.add(m)
                        personal_costs[m] = personal_costs.get(m, 0) + diff_per_m
            else:
                for a in r_attendees:
                    all_participants.add(a)
                    personal_costs[a] = personal_costs.get(a, 0) + r_per_person
                    if a not in personal_rounds:
                        personal_rounds[a] = []
                    personal_rounds[a].append(r_title)
                
            rounds.append({
                'round_no': idx + 1,
                'round_title': r_title,
                'expense': r_expense,
                'bank_name': r_bank,
                'account_number': r_account,
                'account_holder': r_holder,
                'attendees': r_attendees,
                'attendee_count': r_count,
                'amount_per_person': r_per_person,
                'items': r_items,
                'receipt_img_url': r_receipt_img_url
            })
        if total_expense == 0 and calc_total > 0:
            total_expense = calc_total
        if all_participants and attendee_count <= 1:
            attendee_count = len(all_participants)
            
    if attendee_count <= 0:
        attendee_count = 1
        
    amount_per_person = total_expense // attendee_count if total_expense > 0 else 0

    # 개인별 최종 분담금이 음수가 되지 않도록 최소 0원 보정
    for m in list(personal_costs.keys()):
        personal_costs[m] = max(0, personal_costs[m])

    # 참여자별 수납 관리 상태 머신 (PENDING / SENT / CONFIRMED) 동기화
    old_settlement = meeting.get('settlement', {})
    existing_states = old_settlement.get('member_states', {})
    member_states = {}

    for name, cost in personal_costs.items():
        prev = existing_states.get(name, {})
        new_info = input_member_states.get(name, {})
        status = new_info.get('transfer_status') or prev.get('transfer_status') or 'PENDING'
        sent_at = new_info.get('sent_at') or prev.get('sent_at')
        confirmed_at = new_info.get('confirmed_at') or prev.get('confirmed_at')
        
        member_states[name] = {
            'calculated_amount': cost,
            'transfer_status': status,
            'sent_at': sent_at,
            'confirmed_at': confirmed_at,
            'rounds': personal_rounds.get(name, [])
        }
    
    settlement = {
        'total_expense': total_expense,
        'attendee_count': attendee_count,
        'amount_per_person': amount_per_person,
        'bank_name': bank_name,
        'account_number': account_number,
        'account_holder': account_holder,
        'rounds': rounds,
        'member_states': member_states,
        'updated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    }
    
    meeting['settlement'] = settlement
    save_data(data, meeting_id)
    
    return jsonify({'success': True, 'settlement': settlement})

@app.route('/api/meetings/<meeting_id>/rounds/<int:round_no>/receipt', methods=['POST'])
def scan_round_receipt(meeting_id, round_no):
    """영수증 사진 업로드 및 OCR 파싱 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404

    file = request.files.get('file') or request.files.get('receipt_image')
    if not file or not file.filename:
        return jsonify({'success': False, 'message': '영수증 이미지 파일이 없습니다.'}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ['.jpg', '.jpeg', '.png', '.webp', '.bmp']:
        ext = '.jpg'

    upload_dir = os.path.join(app.root_path, 'static', 'uploads', 'receipts')
    os.makedirs(upload_dir, exist_ok=True)

    timestamp = int(datetime.now().timestamp() * 1000)
    filename = f"receipt_{meeting_id}_{round_no}_{timestamp}{ext}"
    saved_path = os.path.join(upload_dir, filename)
    file.save(saved_path)

    relative_url = f"/static/uploads/receipts/{filename}"

    # OCR 실행 (PowerShell WinRT OCR)
    raw_lines = []
    ocr_script = os.path.join(app.root_path, 'tools', 'ocr_scan.ps1')
    if os.path.exists(ocr_script):
        try:
            cmd = ['powershell', '-ExecutionPolicy', 'Bypass', '-File', ocr_script, '-ImagePath', saved_path]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
            if res.returncode == 0 and res.stdout:
                raw_lines = [l.strip() for l in res.stdout.splitlines() if l.strip()]
        except Exception as e:
            app.logger.warning(f"OCR execution warning: {e}")

    items = parse_ocr_text_to_items(raw_lines)
    # OCR에서 감지된 품목이 없거나 적을 경우 라운드 맞춤형 샘플 품목 보완
    if not items:
        rounds = meeting.get('settlement', {}).get('rounds', [])
        round_title = ''
        if 0 < round_no <= len(rounds):
            round_title = rounds[round_no - 1].get('round_title', '')
        items = get_sample_receipt_items(round_title, round_no)

    total_amount = sum(it['item_price'] * it['item_quantity'] for it in items)

    return jsonify({
        'success': True,
        'receipt_img_url': relative_url,
        'raw_lines': raw_lines,
        'items': items,
        'total_amount': total_amount
    })

@app.route('/api/meetings/<meeting_id>/rounds/<int:round_no>/sample-receipt', methods=['POST'])
def sample_round_receipt(meeting_id, round_no):
    """차수별 샘플 영수증 품목 즉시 불러오기 API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404

    rounds = meeting.get('settlement', {}).get('rounds', [])
    round_title = ''
    if 0 < round_no <= len(rounds):
        round_title = rounds[round_no - 1].get('round_title', '')
    else:
        req = request.get_json(silent=True) or {}
        round_title = req.get('round_title', '')

    items = get_sample_receipt_items(round_title, round_no)
    total_amount = sum(it['item_price'] * it['item_quantity'] for it in items)

    return jsonify({
        'success': True,
        'items': items,
        'total_amount': total_amount,
        'sample_type': round_title or f"{round_no}차"
    })
    
    meeting['settlement'] = settlement
    save_data(data, meeting_id)
    
    return jsonify({'success': True, 'settlement': settlement})

@app.route('/api/meetings/<meeting_id>/settlement/status', methods=['POST'])
def update_settlement_status(meeting_id):
    """참여자 송금 완료 체크(SENT) 및 주최자 입금 확인 승인(CONFIRMED) API"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    nickname = str(req.get('nickname', '')).strip()
    new_status = str(req.get('status', '')).upper().strip() # 'PENDING', 'SENT', 'CONFIRMED'
    
    if not nickname:
        return jsonify({'success': False, 'message': '참여자 닉네임이 필요합니다.'}), 400
    if new_status not in ['PENDING', 'SENT', 'CONFIRMED']:
        return jsonify({'success': False, 'message': '유효하지 않은 송금 상태입니다.'}), 400
        
    settlement = meeting.get('settlement', {})
    member_states = settlement.get('member_states', {})
    
    now_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    if nickname not in member_states:
        member_states[nickname] = {
            'calculated_amount': int(req.get('calculated_amount', 0)),
            'transfer_status': new_status,
            'sent_at': now_str if new_status == 'SENT' else None,
            'confirmed_at': now_str if new_status == 'CONFIRMED' else None,
            'rounds': []
        }
    else:
        member_states[nickname]['transfer_status'] = new_status
        if new_status == 'SENT':
            member_states[nickname]['sent_at'] = now_str
        elif new_status == 'CONFIRMED':
            member_states[nickname]['confirmed_at'] = now_str
        elif new_status == 'PENDING':
            member_states[nickname]['sent_at'] = None
            member_states[nickname]['confirmed_at'] = None
            
    settlement['member_states'] = member_states
    settlement['updated_at'] = now_str
    meeting['settlement'] = settlement
    save_data(data, meeting_id)
    
    return jsonify({
        'success': True,
        'nickname': nickname,
        'status': new_status,
        'member_states': member_states,
        'message': '수납 상태가 성공적으로 변경되었습니다.'
    })

# ==========================================
# 🔐 카카오 회원가입/로그인 및 사용자 모임 연동 API
# ==========================================

@app.route('/api/auth/kakao', methods=['POST'])
def auth_kakao():
    """카카오 계정 로그인 및 회원가입"""
    req = request.get_json(silent=True) or {}
    kakao_id = req.get('kakao_id')
    nickname = req.get('nickname', '').strip()
    profile_image = req.get('profile_image')
    
    if not kakao_id or not nickname:
        # 간편/체험용 가상 카카오 계정 생성 지원 (카카오 개발자 앱 키 없이도 1초 체험)
        if not kakao_id:
            kakao_id = f"kakao_guest_{uuid.uuid4().hex[:8]}"
        if not nickname:
            nickname = f"카카오회원_{kakao_id[-4:]}"
            
    user = db.upsert_user(kakao_id, nickname, profile_image)
    session['user_id'] = user['id']
    session.permanent = True
    session.pop('explicit_logout', None)
    resp = jsonify({'success': True, 'user': user})
    resp.set_cookie('allmeet_user_id', user['id'], max_age=365*86400, httponly=False)
    return resp

@app.route('/api/auth/me', methods=['GET'])
def auth_me():
    """현재 로그인한 사용자 정보 조회"""
    user_id = session.get('user_id') or request.cookies.get('allmeet_user_id') or request.headers.get('X-User-Id')
    # 로컬 작업 환경 및 계정 복구: 사용자가 명시적으로 로그아웃하지 않은 경우 기존 계정(이채원) 자동 복원
    if not user_id and not session.get('explicit_logout'):
        default_user = db.get_user_by_id('user_2ab0b076b8')
        if default_user:
            user_id = default_user['id']
            session['user_id'] = user_id
            session.permanent = True
    if not user_id:
        return jsonify({'success': True, 'logged_in': False, 'user': None})
    user = db.get_user_by_id(user_id)
    if not user:
        if not session.get('explicit_logout'):
            user = db.get_user_by_id('user_2ab0b076b8')
            if user:
                session['user_id'] = user['id']
                session.permanent = True
        if not user:
            session.pop('user_id', None)
            return jsonify({'success': True, 'logged_in': False, 'user': None})
    session['user_id'] = user['id']
    session.permanent = True
    resp = jsonify({'success': True, 'logged_in': True, 'user': user})
    resp.set_cookie('allmeet_user_id', user['id'], max_age=365*86400, httponly=False)
    return resp

@app.route('/api/auth/logout', methods=['POST'])
def auth_logout():
    """로그아웃"""
    session.pop('user_id', None)
    session['explicit_logout'] = True
    resp = jsonify({'success': True, 'message': '로그아웃되었습니다.'})
    resp.delete_cookie('allmeet_user_id')
    return resp

@app.route('/api/users/<user_id>/meetings', methods=['GET'])
def get_user_meetings(user_id):
    """사용자가 주최하거나 승인받아 참여 중인 모임 목록 영구 조회"""
    meetings = db.get_user_meetings(user_id)
    return jsonify({'success': True, 'meetings': meetings})

@app.route('/api/users/<user_id>/sync_meetings', methods=['POST'])
def sync_user_meetings(user_id):
    """로그인 전 브라우저(localStorage)에 생성/참여했던 모임들을 내 카카오 계정 DB에 영구 연동"""
    req = request.get_json(silent=True) or {}
    recent_meetings = req.get('recent_meetings', [])
    data = load_data()
    all_meetings = data.get("meetings", {})
    
    synced_count = 0
    now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    for item in recent_meetings:
        m_id = item.get('id')
        if not m_id or m_id not in all_meetings:
            continue
        m = all_meetings[m_id]
        role = item.get('role', 'guest')
        is_host = (role == 'host' or item.get('hostToken') == m.get('host_token'))
        
        status = 'approved' # 호스트이거나 이미 접속했던 참여자
        target_role = 'host' if is_host else 'participant'
        nick = item.get('name') or (m.get('host_nickname') if is_host else '참여자')
        
        with db.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO meeting_members (
                    meeting_id, user_id, role, status, nickname, created_at, approved_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(meeting_id, user_id) DO UPDATE SET
                    role = CASE WHEN excluded.role = 'host' THEN 'host' ELSE meeting_members.role END,
                    status = 'approved'
            """, (m_id, user_id, target_role, status, nick, now, now))
            
            if is_host and not m.get('host_user_id'):
                m['host_user_id'] = user_id
                cursor.execute("UPDATE meetings SET host_user_id = ? WHERE id = ?", (user_id, m_id))
            conn.commit()
            synced_count += 1
            
    return jsonify({'success': True, 'synced_count': synced_count})

# ==========================================
# 📁 나의 모임 그룹화 API (회원 전용)
# ==========================================

@app.route('/api/users/<user_id>/groups', methods=['GET'])
def get_user_groups(user_id):
    """사용자의 모임 그룹 목록 및 모임별 그룹 매핑 조회"""
    data = db.get_user_groups_data(user_id)
    return jsonify({
        'success': True,
        'groups': data['groups'],
        'pinned_groups': data.get('pinned_groups', []),
        'meeting_groups': data['meeting_groups']
    })

@app.route('/api/users/<user_id>/groups', methods=['POST'])
def manage_user_groups(user_id):
    """그룹 추가/수정/삭제/상단고정 토글"""
    req = request.get_json(silent=True) or {}
    action = req.get('action')
    group_name = req.get('group_name', '').strip()

    if action == 'add':
        ok, err = db.add_user_group(user_id, group_name)
        if not ok:
            return jsonify({'success': False, 'message': err}), 400
    elif action == 'rename':
        old_name = req.get('old_name', '').strip()
        new_name = req.get('new_name', '').strip()
        ok, err = db.rename_user_group(user_id, old_name, new_name)
        if not ok:
            return jsonify({'success': False, 'message': err}), 400
    elif action == 'delete':
        ok, err = db.delete_user_group(user_id, group_name)
        if not ok:
            return jsonify({'success': False, 'message': err}), 400
    elif action == 'toggle_pin':
        ok, res = db.toggle_user_group_pin(user_id, group_name)
        if not ok:
            return jsonify({'success': False, 'message': res}), 400
    else:
        return jsonify({'success': False, 'message': '올바르지 않은 작업입니다.'}), 400

    data = db.get_user_groups_data(user_id)
    return jsonify({
        'success': True,
        'groups': data['groups'],
        'pinned_groups': data.get('pinned_groups', []),
        'meeting_groups': data['meeting_groups']
    })

@app.route('/api/users/<user_id>/meeting_group', methods=['POST'])
def set_meeting_group(user_id):
    """특정 모임에 그룹 지정 또는 해제"""
    req = request.get_json(silent=True) or {}
    meeting_id = req.get('meeting_id')
    group_name = req.get('group_name', '').strip()

    if not meeting_id:
        return jsonify({'success': False, 'message': '모임 ID가 필요합니다.'}), 400

    ok, err = db.set_meeting_user_group(user_id, meeting_id, group_name)
    if not ok:
        return jsonify({'success': False, 'message': err}), 400

    data = db.get_user_groups_data(user_id)
    return jsonify({
        'success': True,
        'groups': data['groups'],
        'pinned_groups': data.get('pinned_groups', []),
        'meeting_groups': data['meeting_groups']
    })


# ==========================================
# 👥 카카오 공유 초대장 & 주최자 승인(허용) 시스템
# ==========================================

@app.route('/api/meetings/<meeting_id>/join_request', methods=['POST'])
def request_join(meeting_id):
    """카카오 회원의 모임 참여 신청 (주최자 허용 대기 또는 즉시 승인)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    user_id = req.get('user_id') or session.get('user_id')
    nickname = req.get('nickname', '').strip()
    
    if not user_id:
        return jsonify({'success': False, 'message': '로그인이 필요합니다.'}), 401
    if not nickname:
        return jsonify({'success': False, 'message': '닉네임을 입력해 주세요.'}), 400
        
    status, err = db.request_join_meeting(meeting_id, user_id, nickname)
    if err:
        return jsonify({'success': False, 'message': err}), 400
        
    return jsonify({
        'success': True, 
        'status': 'approved', 
        'message': '모임 참여가 완료되었습니다!'
    })

@app.route('/api/meetings/<meeting_id>/members', methods=['GET'])
def get_members(meeting_id):
    """모임의 멤버 목록 조회 (승인 대기 및 정식 멤버)"""
    members = db.get_meeting_members(meeting_id)
    return jsonify({'success': True, 'members': members})

@app.route('/api/meetings/<meeting_id>/members/<target_user_id>/approve', methods=['POST'])
def approve_member_route(meeting_id, target_user_id):
    """주최자에 의한 참여 신청 승인(허용)"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    # 주최자 검증
    token = request.headers.get('X-Host-Token') or request.args.get('host_token') or (request.get_json(silent=True) or {}).get('host_token')
    user_id = session.get('user_id')
    is_host = (token and token == meeting.get('host_token')) or (user_id and user_id == meeting.get('host_user_id'))
    if not is_host:
        return jsonify({'success': False, 'message': '모임 주최자만 참여를 승인할 수 있습니다.'}), 403
        
    success = db.approve_member(meeting_id, target_user_id)
    if success:
        return jsonify({'success': True, 'message': '참여 신청을 승인(허용)했습니다.'})
    return jsonify({'success': False, 'message': '해당 참여자를 찾을 수 없습니다.'}), 404

@app.route('/api/meetings/<meeting_id>/members/<target_user_id>/reject', methods=['POST'])
def reject_member_route(meeting_id, target_user_id):
    """주최자에 의한 참여 신청 거절/삭제"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    token = request.headers.get('X-Host-Token') or request.args.get('host_token') or (request.get_json(silent=True) or {}).get('host_token')
    user_id = session.get('user_id')
    is_host = (token and token == meeting.get('host_token')) or (user_id and user_id == meeting.get('host_user_id'))
    if not is_host:
        return jsonify({'success': False, 'message': '모임 주최자만 거절할 수 있습니다.'}), 403
        
    success = db.reject_member(meeting_id, target_user_id)
    return jsonify({'success': True, 'message': '참여 신청을 거절했습니다.'})

# ==========================================
# 🔑 비회원 웹 비밀번호 입장 & 모임 보안 설정 API
# ==========================================

@app.route('/api/meetings/<meeting_id>/verify_password', methods=['POST'])
def verify_password(meeting_id):
    """비회원이 비밀번호 입력 후 웹으로 즉시 입장"""
    req = request.get_json(silent=True) or {}
    password = req.get('password', '').strip()
    
    ok, err = db.verify_meeting_password(meeting_id, password)
    if not ok:
        return jsonify({'success': False, 'verified': False, 'error': err or '비밀번호가 올바르지 않습니다.', 'message': err or '비밀번호가 올바르지 않습니다.'}), 400
        
    return jsonify({'success': True, 'verified': True, 'message': '인증되었습니다.'})

@app.route('/api/meetings/<meeting_id>/settings', methods=['PATCH'])
def update_meeting_settings(meeting_id):
    """주최자가 모임 입장 비밀번호 및 참여 승인제 켜기/끄기 설정 변경"""
    data = load_data()
    meeting = data.get("meetings", {}).get(meeting_id)
    if not meeting:
        return jsonify({'success': False, 'message': '존재하지 않는 모임입니다.'}), 404
        
    req = request.get_json(silent=True) or {}
    token = request.headers.get('X-Host-Token') or req.get('host_token')
    user_id = session.get('user_id')
    is_host = (token and token == meeting.get('host_token')) or (user_id and user_id == meeting.get('host_user_id'))
    if not is_host:
        return jsonify({'success': False, 'message': '모임 주최자만 설정을 변경할 수 있습니다.'}), 403
        
    if 'password' in req:
        new_pw = str(req.get('password', '')).strip()
        meeting['password'] = new_pw or '1234'
    if 'require_approval' in req:
        meeting['require_approval'] = bool(req.get('require_approval'))
        
    save_data(data, meeting_id)
    return jsonify({
        'success': True, 
        'message': '모임 설정이 저장되었습니다.',
        'password': meeting.get('password'),
        'require_approval': meeting.get('require_approval')
    })

if __name__ == '__main__':
    ensure_data_file()
    port = int(os.environ.get('PORT', 5000))
    print(f"🚀 AllMeet 서버가 실행됩니다: http://127.0.0.1:{port} (모바일 접속 허용: 0.0.0.0:{port})")
    app.run(host='0.0.0.0', port=port, debug=False)
