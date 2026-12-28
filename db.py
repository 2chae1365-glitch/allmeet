import os
import sqlite3
import json
import uuid
import datetime

DB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
DB_FILE = os.path.join(DB_DIR, 'allmeet.db')
JSON_FILE = os.path.join(DB_DIR, 'meetings.json')

def get_connection():
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_FILE, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn

def init_db():
    os.makedirs(DB_DIR, exist_ok=True)
    with get_connection() as conn:
        cursor = conn.cursor()
        
        # 1. 사용자 테이블 (카카오 계정 연동)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                kakao_id TEXT UNIQUE,
                nickname TEXT NOT NULL,
                profile_image TEXT,
                created_at TEXT,
                last_login_at TEXT
            )
        """)
        
        # 2. 모임 정보 테이블 (영구 저장 및 비회원 비밀번호 설정 포함)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS meetings (
                id TEXT PRIMARY KEY,
                title TEXT,
                host_nickname TEXT,
                host_token TEXT,
                host_user_id TEXT,
                meeting_time TEXT,
                password TEXT DEFAULT '1234',
                require_approval INTEGER DEFAULT 0,
                data_json TEXT,
                created_at TEXT,
                updated_at TEXT,
                FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE SET NULL
            )
        """)
        
        # 3. 모임 멤버십 관리 테이블
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS meeting_members (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                meeting_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                role TEXT DEFAULT 'participant',
                status TEXT DEFAULT 'approved',
                nickname TEXT,
                created_at TEXT,
                approved_at TEXT,
                UNIQUE(meeting_id, user_id),
                FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        """)

        # 4. 정규화 장소 후보 테이블 (RDBMS 관계형 연동)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS places (
                id TEXT PRIMARY KEY,
                meeting_id TEXT NOT NULL,
                name TEXT NOT NULL,
                link TEXT,
                category TEXT,
                memo TEXT,
                creator TEXT,
                vote_count INTEGER DEFAULT 0,
                created_at TEXT,
                FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )
        """)

        # 5. 정규화 장소 투표 내역 테이블
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS votes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                meeting_id TEXT NOT NULL,
                place_id TEXT NOT NULL,
                voter_name TEXT NOT NULL,
                created_at TEXT,
                UNIQUE(meeting_id, place_id, voter_name),
                FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )
        """)

        # 6. 정규화 시간표/일정 조율 테이블
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS timetables (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                meeting_id TEXT NOT NULL,
                voter_name TEXT NOT NULL,
                slot_key TEXT NOT NULL,
                status TEXT DEFAULT 'ok',
                created_at TEXT,
                UNIQUE(meeting_id, voter_name, slot_key),
                FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )
        """)

        # 7. 정규화 회비/비용 정산 테이블
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS settlements (
                id TEXT PRIMARY KEY,
                meeting_id TEXT NOT NULL UNIQUE,
                title TEXT,
                total_amount INTEGER DEFAULT 0,
                bank_name TEXT,
                account_number TEXT,
                account_holder TEXT,
                data_json TEXT,
                created_at TEXT,
                updated_at TEXT,
                FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )
        """)

        # 8. 사용자별 모임 커스텀 그룹 및 매핑 테이블
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_custom_groups (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                group_name TEXT NOT NULL,
                created_at TEXT,
                is_pinned INTEGER DEFAULT 0,
                UNIQUE(user_id, group_name)
            )
        """)
        try:
            cursor.execute("ALTER TABLE user_custom_groups ADD COLUMN is_pinned INTEGER DEFAULT 0")
        except Exception:
            pass
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_meeting_groups (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                meeting_id TEXT NOT NULL,
                group_name TEXT NOT NULL,
                created_at TEXT,
                UNIQUE(user_id, meeting_id)
            )
        """)

        # 9. 고속 쿼리 성능을 위한 핵심 인덱스(Index) 생성
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_users_kakao_id ON users(kakao_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_meetings_host_user_id ON meetings(host_user_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_meetings_created_at ON meetings(created_at DESC)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_meeting_members_user_id ON meeting_members(user_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_meeting_members_meeting_id ON meeting_members(meeting_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_places_meeting_id ON places(meeting_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_votes_meeting_id ON votes(meeting_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_timetables_meeting_id ON timetables(meeting_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_custom_groups_user_id ON user_custom_groups(user_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_meeting_groups_user_id ON user_meeting_groups(user_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_meeting_groups_meeting_id ON user_meeting_groups(meeting_id)")

        # 주최자 승인제 폐지: 기존에 대기(pending) 상태였던 멤버들도 모두 즉시 승인(approved) 처리
        cursor.execute("UPDATE meeting_members SET status = 'approved' WHERE status = 'pending'")
        conn.commit()

    # 스냅샷 자동 백업 수행
    backup_database()
    
    # 기존 JSON 데이터가 있다면 SQLite DB로 마이그레이션
    migrate_from_json_if_needed()

def migrate_from_json_if_needed():
    if not os.path.exists(JSON_FILE):
        return
    try:
        with open(JSON_FILE, 'r', encoding='utf-8') as f:
            raw_data = json.load(f)
        meetings = raw_data.get('meetings', {})
        if not meetings:
            return
            
        with get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM meetings")
            count = cursor.fetchone()[0]
            
            # DB가 비어있거나 JSON에 모임이 더 많다면 마이그레이션 진행
            if count < len(meetings):
                now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                for m_id, m in meetings.items():
                    cursor.execute("SELECT id FROM meetings WHERE id = ?", (m_id,))
                    if cursor.fetchone():
                        continue
                    
                    title = m.get('title') or m.get('meeting_name')
                    host_nickname = m.get('host_nickname') or '모임장'
                    host_token = m.get('host_token')
                    meeting_time = m.get('meeting_time') or m.get('time')
                    password = m.get('password') or '1234'
                    require_approval = 1 if m.get('require_approval', True) else 0
                    
                    # JSON 본체에도 password, require_approval 보장
                    m['password'] = password
                    m['require_approval'] = bool(require_approval)
                    
                    cursor.execute("""
                        INSERT OR REPLACE INTO meetings (
                            id, title, host_nickname, host_token, host_user_id,
                            meeting_time, password, require_approval, data_json,
                            created_at, updated_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (
                        m_id, title, host_nickname, host_token, m.get('host_user_id'),
                        meeting_time, password, require_approval, json.dumps(m, ensure_ascii=False),
                        m.get('created_at') or now, now
                    ))
                conn.commit()
                print(f"[DB] Successfully migrated {len(meetings)} meetings from meetings.json to SQLite!")
    except Exception as e:
        print(f"[DB] Migration error: {e}")

def save_meeting(meeting_id, meeting_dict):
    """SQLite에 모임 데이터 저장 및 JSON 파일 실시간 동기화"""
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    title = meeting_dict.get('title') or meeting_dict.get('meeting_name')
    host_nickname = meeting_dict.get('host_nickname')
    host_token = meeting_dict.get('host_token')
    host_user_id = meeting_dict.get('host_user_id')
    meeting_time = meeting_dict.get('meeting_time') or meeting_dict.get('time')
    password = meeting_dict.get('password', '1234')
    require_approval = 1 if meeting_dict.get('require_approval', False) else 0
    
    # meeting_dict 내부에도 일관성 유지
    meeting_dict['id'] = meeting_id
    meeting_dict['password'] = password
    meeting_dict['require_approval'] = bool(require_approval)
    data_json = json.dumps(meeting_dict, ensure_ascii=False)
    
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT OR REPLACE INTO meetings (
                id, title, host_nickname, host_token, host_user_id,
                meeting_time, password, require_approval, data_json,
                created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?,
                COALESCE((SELECT created_at FROM meetings WHERE id = ?), ?),
                ?
            )
        """, (
            meeting_id, title, host_nickname, host_token, host_user_id,
            meeting_time, password, require_approval, data_json,
            meeting_id, now, now
        ))
        
        # 호스트 유저가 지정되어 있다면 호스트 멤버십 자동 등록
        if host_user_id:
            cursor.execute("""
                INSERT OR REPLACE INTO meeting_members (
                    meeting_id, user_id, role, status, nickname, created_at, approved_at
                ) VALUES (?, ?, 'host', 'approved', ?, ?, ?)
            """, (meeting_id, host_user_id, host_nickname or '모임장', now, now))

        # 정규화 테이블 동기화 (places & votes)
        places = meeting_dict.get('candidate_places') or meeting_dict.get('places') or []
        for p in places:
            p_id = str(p.get('id') or p.get('place_id') or uuid.uuid4().hex[:8])
            p_name = p.get('name') or p.get('place_name') or '장소'
            p_link = p.get('link') or p.get('url') or ''
            p_cat = p.get('category') or '기타'
            p_memo = p.get('memo') or ''
            p_creator = p.get('creator') or p.get('registered_by') or ''
            p_votes = p.get('votes') or []
            cursor.execute("""
                INSERT OR REPLACE INTO places (
                    id, meeting_id, name, link, category, memo, creator, vote_count, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (p_id, meeting_id, p_name, p_link, p_cat, p_memo, p_creator, len(p_votes), now))
            
            for voter in p_votes:
                cursor.execute("""
                    INSERT OR IGNORE INTO votes (meeting_id, place_id, voter_name, created_at)
                    VALUES (?, ?, ?, ?)
                """, (meeting_id, p_id, str(voter), now))

        # 정산 정보 동기화
        settlement = meeting_dict.get('settlement')
        if settlement and isinstance(settlement, dict):
            s_id = str(settlement.get('id') or f"set_{meeting_id}")
            cursor.execute("""
                INSERT OR REPLACE INTO settlements (
                    id, meeting_id, title, total_amount, bank_name, account_number, account_holder, data_json, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                s_id, meeting_id, settlement.get('title') or meeting_dict.get('title'), settlement.get('total_amount') or settlement.get('total_expense', 0),
                settlement.get('bank_name'), settlement.get('account_number'), settlement.get('account_holder'),
                json.dumps(settlement, ensure_ascii=False), now, now
            ))
            
        conn.commit()

def delete_meeting(meeting_id):
    """SQLite 및 JSON에서 모임 삭제"""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM meetings WHERE id = ?", (meeting_id,))
        cursor.execute("DELETE FROM meeting_members WHERE meeting_id = ?", (meeting_id,))
        cursor.execute("DELETE FROM places WHERE meeting_id = ?", (meeting_id,))
        cursor.execute("DELETE FROM votes WHERE meeting_id = ?", (meeting_id,))
        cursor.execute("DELETE FROM timetables WHERE meeting_id = ?", (meeting_id,))
        cursor.execute("DELETE FROM settlements WHERE meeting_id = ?", (meeting_id,))
        conn.commit()

def backup_database():
    """SQLite 온라인 백업 API를 사용한 안전한 스냅샷 백업"""
    backup_file = os.path.join(DB_DIR, 'allmeet_backup.db')
    try:
        with get_connection() as src_conn:
            dst_conn = sqlite3.connect(backup_file)
            src_conn.backup(dst_conn)
            dst_conn.close()
        return True, backup_file
    except Exception as e:
        print(f"[DB] Backup error: {e}")
        return False, str(e)

def get_db_status():
    """데이터베이스 시스템 종합 상태 및 통계 반환"""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("PRAGMA journal_mode")
        journal_mode = cursor.fetchone()[0]
        cursor.execute("PRAGMA page_count")
        page_count = cursor.fetchone()[0]
        cursor.execute("PRAGMA page_size")
        page_size = cursor.fetchone()[0]
        db_size_bytes = page_count * page_size
        
        tables_stats = {}
        tables = ['users', 'meetings', 'meeting_members', 'places', 'votes', 'timetables', 'settlements']
        for t in tables:
            try:
                cursor.execute(f"SELECT COUNT(*) FROM {t}")
                tables_stats[t] = cursor.fetchone()[0]
            except Exception:
                tables_stats[t] = 0
                
        backup_file = os.path.join(DB_DIR, 'allmeet_backup.db')
        has_backup = os.path.exists(backup_file)
        backup_time = datetime.datetime.fromtimestamp(os.path.getmtime(backup_file)).strftime('%Y-%m-%d %H:%M:%S') if has_backup else None
        
        return {
            "status": "healthy",
            "rdbms": "SQLite 3",
            "features": [
                "ACID Transactions",
                "WAL (Write-Ahead Logging)",
                "Foreign Key Constraints",
                "Indexed Queries",
                "Online Snapshot Backup"
            ],
            "db_file": DB_FILE,
            "db_size_kb": round(db_size_bytes / 1024, 2),
            "journal_mode": str(journal_mode).upper(),
            "tables": tables_stats,
            "backup": {
                "active": has_backup,
                "file": backup_file if has_backup else None,
                "last_backup_at": backup_time
            }
        }

def get_meeting(meeting_id):
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM meetings WHERE id = ?", (meeting_id,))
        row = cursor.fetchone()
        if not row:
            return None
        try:
            data = json.loads(row['data_json'])
            # 최신 DB 컬럼 값 동기화
            data['password'] = row['password']
            data['require_approval'] = bool(row['require_approval'])
            data['host_user_id'] = row['host_user_id']
            return data
        except Exception:
            return None

def get_all_meetings_dict():
    """기존 코드와의 100% 호환성을 위해 {'meetings': {m_id: m_data, ...}} 반환"""
    result = {"meetings": {}}
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, data_json, password, require_approval, host_user_id FROM meetings")
        rows = cursor.fetchall()
        for r in rows:
            try:
                m = json.loads(r['data_json'])
                m['password'] = r['password']
                m['require_approval'] = bool(r['require_approval'])
                m['host_user_id'] = r['host_user_id']
                result["meetings"][r['id']] = m
            except Exception:
                pass
    return result

def sync_db_to_json_file():
    """DB의 모든 모임을 meetings.json 파일에 안전하게 덤프 백업"""
    all_data = get_all_meetings_dict()
    temp_file = JSON_FILE + f'.tmp_{os.getpid()}_{uuid.uuid4().hex[:6]}'
    try:
        with open(temp_file, 'w', encoding='utf-8') as f:
            json.dump(all_data, f, ensure_ascii=False, indent=2)
        os.replace(temp_file, JSON_FILE)
    except Exception as e:
        print(f"[DB] Error syncing to JSON file: {e}")
        if os.path.exists(temp_file):
            try: os.remove(temp_file)
            except: pass

# --- 사용자(카카오 계정) 관리 ---

def upsert_user(kakao_id, nickname, profile_image=None):
    """카카오 계정으로 사용자 등록 또는 로그인 갱신"""
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE kakao_id = ?", (str(kakao_id),))
        row = cursor.fetchone()
        if row:
            user_id = row['id']
            cursor.execute("""
                UPDATE users 
                SET nickname = ?, profile_image = COALESCE(?, profile_image), last_login_at = ?
                WHERE id = ?
            """, (nickname, profile_image, now, user_id))
        else:
            user_id = f"user_{uuid.uuid4().hex[:10]}"
            cursor.execute("""
                INSERT INTO users (id, kakao_id, nickname, profile_image, created_at, last_login_at)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (user_id, str(kakao_id), nickname, profile_image, now, now))
        conn.commit()
        
        cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        u = cursor.fetchone()
        return dict(u)

def get_user_by_id(user_id):
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        row = cursor.fetchone()
        return dict(row) if row else None

# --- 모임 멤버십 시스템 (주최자 승인제 폐지: 링크 입장 시 즉시 및 영구 approved) ---

def request_join_meeting(meeting_id, user_id, nickname):
    """
    참여자가 모임 참여 신청
    주최자 승인제 삭제: 회원이 링크로 한번 입장하면 즉시 approved로 영구 저장되어 제한 없이 입장 가능
    """
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT host_user_id FROM meetings WHERE id = ?", (meeting_id,))
        m = cursor.fetchone()
        if not m:
            return None, "모임이 존재하지 않습니다."
        
        is_host = (m['host_user_id'] == user_id)
        role = 'host' if is_host else 'participant'
        status = 'approved'
            
        cursor.execute("""
            INSERT INTO meeting_members (
                meeting_id, user_id, role, status, nickname, created_at, approved_at
            ) VALUES (?, ?, ?, 'approved', ?, ?, ?)
            ON CONFLICT(meeting_id, user_id) DO UPDATE SET
                nickname = excluded.nickname,
                status = 'approved',
                approved_at = COALESCE(meeting_members.approved_at, excluded.approved_at)
        """, (
            meeting_id, user_id, role, nickname, now, now
        ))
        conn.commit()
        return 'approved', None

def approve_member(meeting_id, user_id):
    """주최자가 참여자 승인(허용)"""
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE meeting_members
            SET status = 'approved', approved_at = ?
            WHERE meeting_id = ? AND user_id = ?
        """, (now, meeting_id, user_id))
        conn.commit()
        return cursor.rowcount > 0

def reject_member(meeting_id, user_id):
    """주최자가 참여자 거절 또는 탈퇴"""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            DELETE FROM meeting_members
            WHERE meeting_id = ? AND user_id = ?
        """, (meeting_id, user_id))
        conn.commit()
        return cursor.rowcount > 0

def get_meeting_members(meeting_id):
    """모임의 참여자 목록 조회 (승인됨 및 승인 대기 포함)"""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT m.*, u.kakao_id, u.profile_image, u.nickname as user_nickname
            FROM meeting_members m
            JOIN users u ON m.user_id = u.id
            WHERE m.meeting_id = ?
            ORDER BY 
                CASE m.role WHEN 'host' THEN 0 ELSE 1 END,
                CASE m.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
                m.created_at ASC
        """, (meeting_id,))
        rows = cursor.fetchall()
        return [dict(r) for r in rows]

def get_user_meetings(user_id):
    """
    로그인한 사용자의 모임 목록 조회
    내가 주최한 모임 + 내가 승인되어 참여 중인 모임 (+ 대기 중인 모임)
    """
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                m.id, m.title, m.host_nickname, m.host_token, m.meeting_time,
                m.password, m.require_approval, m.created_at,
                mem.role, mem.status, mem.nickname as my_nickname
            FROM meeting_members mem
            JOIN meetings m ON mem.meeting_id = m.id
            WHERE mem.user_id = ?
            ORDER BY m.created_at DESC
        """, (user_id,))
        rows = cursor.fetchall()
        
        result = []
        for r in rows:
            item = dict(r)
            item['meeting_name'] = item.get('title', '')
            # 장소 개수 및 투표 등 간략 정보 추출
            meeting_data = get_meeting(r['id'])
            if meeting_data:
                item['place_count'] = len(meeting_data.get('places', []))
                item['settlement'] = bool(meeting_data.get('settlement'))
                item['is_confirmed'] = bool(meeting_data.get('confirmed_place') or meeting_data.get('confirmed_timetable'))
                
                # 미투표 여부(has_unvoted) 계산
                my_nick = (r.get('my_nickname') or '').strip().lower()
                has_unvoted = False
                
                # 1) 일정 투표 미투표 여부
                dt_str = meeting_data.get('meeting_time') or ''
                is_dt_confirmed = bool(meeting_data.get('confirmed_datetime') or (dt_str and dt_str not in ('일정 조율 중', '일정 미정')))
                if not is_dt_confirmed and meeting_data.get('date_poll'):
                    dp_parts = meeting_data.get('date_poll', {}).get('participants', {})
                    dp_nicks = [str(k).strip().lower() for k in dp_parts.keys()]
                    dp_uids = [str(p.get('user_id')) for p in dp_parts.values() if isinstance(p, dict) and p.get('user_id')]
                    if (not my_nick or my_nick not in dp_nicks) and str(user_id) not in dp_uids:
                        has_unvoted = True
                        
                # 2) 장소/기타 투표 미투표 여부
                if not has_unvoted:
                    for p in meeting_data.get('polls', []):
                        if not p.get('is_closed'):
                            p_votes = p.get('votes', {})
                            p_details = p.get('voter_details', {})
                            v_names = [str(p_details.get(vid, {}).get('name', vid)).strip().lower() for vid in p_votes.keys()]
                            if (not my_nick or my_nick not in v_names) and str(user_id) not in p_votes:
                                has_unvoted = True
                                break
                item['has_unvoted'] = has_unvoted
            else:
                item['place_count'] = 0
                item['has_unvoted'] = False
            result.append(item)
        return result

def verify_meeting_password(meeting_id, input_password):
    """비회원 비밀번호 검증"""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT password FROM meetings WHERE id = ?", (meeting_id,))
        row = cursor.fetchone()
        if not row:
            return False, "모임을 찾을 수 없습니다."
        expected = row['password']
        if not expected:
            return True, None # 비밀번호가 설정되어 있지 않으면 통과
        if str(expected).strip() == str(input_password).strip():
            return True, None
        return False, "비밀번호가 일치하지 않습니다."

# ==========================================
# 📁 사용자별 모임 그룹화 (Custom Groups)
# ==========================================

def get_user_groups_data(user_id):
    """사용자가 생성한 그룹 목록 및 모임별 그룹 지정 정보 조회 (고정된 그룹 우선 정렬)"""
    default_groups = ['동아리', '스터디', '친구', '업무']
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT group_name, is_pinned FROM user_custom_groups WHERE user_id = ? ORDER BY is_pinned DESC, id ASC", (user_id,))
        rows = cursor.fetchall()
        groups = [r['group_name'] for r in rows]
        pinned_groups = [r['group_name'] for r in rows if r['is_pinned']]
        if not groups:
            now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            for g in default_groups:
                try:
                    cursor.execute("INSERT OR IGNORE INTO user_custom_groups (user_id, group_name, created_at, is_pinned) VALUES (?, ?, ?, 0)", (user_id, g, now))
                except Exception:
                    pass
            conn.commit()
            groups = default_groups.copy()
            pinned_groups = []

        cursor.execute("SELECT meeting_id, group_name FROM user_meeting_groups WHERE user_id = ?", (user_id,))
        m_rows = cursor.fetchall()
        meeting_groups = {r['meeting_id']: r['group_name'] for r in m_rows}

        return {
            'groups': groups,
            'pinned_groups': pinned_groups,
            'meeting_groups': meeting_groups
        }

def toggle_user_group_pin(user_id, group_name):
    """그룹 상단 고정/고정 해제 토글"""
    group_name = (group_name or '').strip()
    if not group_name:
        return False, "그룹 이름을 입력해주세요."
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT is_pinned FROM user_custom_groups WHERE user_id = ? AND group_name = ?", (user_id, group_name))
        row = cursor.fetchone()
        if not row:
            return False, "그룹을 찾을 수 없습니다."
        new_pinned = 0 if row['is_pinned'] else 1
        cursor.execute("UPDATE user_custom_groups SET is_pinned = ? WHERE user_id = ? AND group_name = ?", (new_pinned, user_id, group_name))
        conn.commit()
        return True, new_pinned

def add_user_group(user_id, group_name):
    """새 그룹 생성"""
    group_name = (group_name or '').strip()
    if not group_name:
        return False, "그룹 이름을 입력해주세요."
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    with get_connection() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute("INSERT INTO user_custom_groups (user_id, group_name, created_at) VALUES (?, ?, ?)", (user_id, group_name, now))
            conn.commit()
            return True, None
        except sqlite3.IntegrityError:
            return False, "이미 존재하는 그룹 이름입니다."

def rename_user_group(user_id, old_name, new_name):
    """그룹 이름 변경 (소속 모임들도 일괄 갱신)"""
    old_name = (old_name or '').strip()
    new_name = (new_name or '').strip()
    if not old_name or not new_name:
        return False, "그룹 이름을 입력해주세요."
    with get_connection() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute("UPDATE user_custom_groups SET group_name = ? WHERE user_id = ? AND group_name = ?", (new_name, user_id, old_name))
            cursor.execute("UPDATE user_meeting_groups SET group_name = ? WHERE user_id = ? AND group_name = ?", (new_name, user_id, old_name))
            conn.commit()
            return True, None
        except sqlite3.IntegrityError:
            return False, "이미 동일한 이름의 그룹이 존재합니다."

def delete_user_group(user_id, group_name):
    """그룹 삭제 (소속 모임은 그룹 지정 해제)"""
    group_name = (group_name or '').strip()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM user_custom_groups WHERE user_id = ? AND group_name = ?", (user_id, group_name))
        cursor.execute("DELETE FROM user_meeting_groups WHERE user_id = ? AND group_name = ?", (user_id, group_name))
        conn.commit()
        return True, None

def set_meeting_user_group(user_id, meeting_id, group_name):
    """특정 모임의 그룹 지정 (빈 문자열이면 해제)"""
    group_name = (group_name or '').strip()
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    with get_connection() as conn:
        cursor = conn.cursor()
        if not group_name:
            cursor.execute("DELETE FROM user_meeting_groups WHERE user_id = ? AND meeting_id = ?", (user_id, meeting_id))
        else:
            cursor.execute("""
                INSERT INTO user_meeting_groups (user_id, meeting_id, group_name, created_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(user_id, meeting_id) DO UPDATE SET group_name = excluded.group_name
            """, (user_id, meeting_id, group_name, now))
        conn.commit()
        return True, None

