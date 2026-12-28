import unittest
import json
import os
from app import app, DATA_FILE, ensure_data_file

class AllMeetTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
        ensure_data_file()

    def test_01_create_meeting_validation(self):
        # 1. 빈 값으로 모임 생성 시도 -> 400 에러
        res = self.app.post('/api/meetings', json={'meeting_name': '  '})
        self.assertEqual(res.status_code, 400)
        data = json.loads(res.data)
        self.assertFalse(data['success'])
        self.assertEqual(data['message'], '모임 이름을 입력해 주세요.')

        # 2. 정상 생성
        res = self.app.post('/api/meetings', json={'meeting_name': '테스트 회식 모임'})
        self.assertEqual(res.status_code, 201)
        data = json.loads(res.data)
        self.assertTrue(data['success'])
        self.assertTrue('meeting_id' in data)
        self.assertTrue('host_token' in data)

    def test_02_place_registration_and_duplicate_check(self):
        # 모임 생성
        res = self.app.post('/api/meetings', json={'meeting_name': '장소 테스트 모임'})
        m_data = json.loads(res.data)
        m_id = m_data['meeting_id']

        # 첫 번째 후보 장소 등록 (성공)
        p_res = self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '맛있는 고기집',
            'address': '강남역 1번 출구'
        })
        self.assertEqual(p_res.status_code, 201)
        p_data = json.loads(p_res.data)
        self.assertEqual(p_data['place']['place_name'], '맛있는 고기집')

        # 중복 후보 장소 등록 시도 -> 400 에러 및 차단 (규칙 2)
        dup_res = self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '맛있는 고기집',
            'address': '다른 주소'
        })
        self.assertEqual(dup_res.status_code, 400)
        dup_data = json.loads(dup_res.data)
        self.assertEqual(dup_data['message'], '이미 등록된 후보 장소입니다.')

    def test_03_voting_and_counts(self):
        # 모임 생성 및 장소 2개 등록
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '투표 테스트 모임'}).data)
        m_id = m_data['meeting_id']

        p1 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '1차 장소'}).data)['place']
        p2 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '2차 장소'}).data)['place']

        # 참여자 1이 p1에 투표
        v1 = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p1['id'],
            'participant_id': 'user_a'
        })
        self.assertEqual(v1.status_code, 200)

        # 참여자 2도 p1에 투표
        v2 = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p1['id'],
            'participant_id': 'user_b'
        })
        self.assertEqual(v2.status_code, 200)

        # 모임 조회하여 득표수 확인 (p1: 2표, p2: 0표)
        get_res = self.app.get(f'/api/meetings/{m_id}')
        meeting = json.loads(get_res.data)['meeting']
        
        places = {p['id']: p['vote_count'] for p in meeting['candidate_places']}
        self.assertEqual(places[p1['id']], 2)
        self.assertEqual(places[p2['id']], 0)
        self.assertEqual(meeting['total_voters'], 2)

    def test_04_host_confirmation(self):
        # 모임 생성
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '확정 테스트 모임'}).data)
        m_id = m_data['meeting_id']
        host_token = m_data['host_token']

        p = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '최종 장소 후보'}).data)['place']

        # 주최자 토큰 없이 확정 시도 -> 403 Forbidden (규칙 3)
        c_fail = self.app.post(f'/api/meetings/{m_id}/confirm', json={'place_id': p['id']})
        self.assertEqual(c_fail.status_code, 403)

        # 주최자 토큰 포함 확정 시도 -> 성공
        c_success = self.app.post(
            f'/api/meetings/{m_id}/confirm', 
            json={'place_id': p['id']},
            headers={'X-Host-Token': hostToken if (hostToken := host_token) else ''}
        )
        self.assertEqual(c_success.status_code, 200)

        # 확정 후 모임 상태 검증
        meeting = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        self.assertEqual(meeting['status'], 'confirmed')
        self.assertEqual(meeting['confirmed_place']['id'], p['id'])

    def test_05_settlement(self):
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '정산 테스트'}).data)
        m_id = m_data['meeting_id']

        # 총 100,000원 지출, 4명 참석 -> 1인당 25,000원
        s_res = self.app.post(f'/api/meetings/{m_id}/settlement', json={
            'total_expense': 100000,
            'attendee_count': 4,
            'account_number': '카카오뱅크 1234-56-7890'
        })
        self.assertEqual(s_res.status_code, 200)
        s_data = json.loads(s_res.data)['settlement']
        self.assertEqual(s_data['amount_per_person'], 25000)
        self.assertEqual(s_data['account_number'], '카카오뱅크 1234-56-7890')

    def test_06_persistence(self):
        # JSON 파일에 실제로 데이터가 영속적으로 써졌는지 파일 확인
        self.assertTrue(os.path.exists(DATA_FILE))
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            disk_data = json.load(f)
        self.assertTrue('meetings' in disk_data)
        self.assertGreater(len(disk_data['meetings']), 0)

    def test_07_category_reorder(self):
        # 모임 생성 후 카테고리 순서 변경 테스트
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '카테고리 순서 테스트'}).data)
        m_id = m_data['meeting_id']
        
        # 카테고리 추가
        self.app.post(f'/api/meetings/{m_id}/categories', json={'category': '☕ 카페'})
        self.app.post(f'/api/meetings/{m_id}/categories', json={'category': '🎳 볼링'})
        
        # 현재 카테고리 확인
        m_res = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        cats = m_res['categories']
        self.assertIn('☕ 카페', cats)
        self.assertIn('🎳 볼링', cats)
        
        # 순서 뒤집어서 재배열 요청
        reversed_cats = list(reversed(cats))
        reorder_res = self.app.post(f'/api/meetings/{m_id}/categories/reorder', json={'categories': reversed_cats})
        self.assertEqual(reorder_res.status_code, 200)
        reorder_data = json.loads(reorder_res.data)
        self.assertTrue(reorder_data['success'])
        self.assertEqual(reorder_data['categories'], reversed_cats)
        
        # 재조회 시에도 순서 유지 검증
        m_after = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        self.assertEqual(m_after['categories'], reversed_cats)

    def test_08_delete_meeting_as_host(self):
        # 모임 생성
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '모임 삭제 테스트'}).data)
        m_id = m_data['meeting_id']
        token = m_data['host_token']

        # 토큰 없이 삭제 시도 -> 403
        del_fail = self.app.delete(f'/api/meetings/{m_id}')
        self.assertEqual(del_fail.status_code, 403)

        # 잘못된 토큰으로 삭제 시도 -> 403
        del_fail_wrong = self.app.delete(f'/api/meetings/{m_id}', json={'host_token': 'wrong-token'})
        self.assertEqual(del_fail_wrong.status_code, 403)

        # 올바른 주최자 토큰으로 삭제 시도 -> 200
        del_ok = self.app.delete(f'/api/meetings/{m_id}', json={'host_token': token})
        self.assertEqual(del_ok.status_code, 200)
        del_data = json.loads(del_ok.data)
        self.assertTrue(del_data['success'])

        # 삭제 후 조회 시 404 검증
        get_res = self.app.get(f'/api/meetings/{m_id}')
        self.assertEqual(get_res.status_code, 404)

if __name__ == '__main__':
    unittest.main()
