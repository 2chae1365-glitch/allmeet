import unittest
import json
from datetime import datetime, timedelta
from app import app, load_data, save_data

class MultiPollTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

        # Create a test meeting
        future_date = (datetime.now() + timedelta(days=2)).strftime('%Y-%m-%d 18:00')
        res = self.app.post('/api/meetings', json={
            'meeting_name': '멀티 투표 테스트 모임',
            'datetime': future_date
        })
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.meeting_id = data['meeting_id']
        self.host_token = data['host_token']

        # Add 3 candidate places across 2 categories
        res1 = self.app.post(f'/api/meetings/{self.meeting_id}/places', json={
            'place_name': '맛있는 고깃집',
            'category': '🍽️ 식사'
        })
        self.assertEqual(res1.status_code, 201)
        self.place1_id = res1.get_json()['place']['id']

        res2 = self.app.post(f'/api/meetings/{self.meeting_id}/places', json={
            'place_name': '신선한 초밥집',
            'category': '🍽️ 식사'
        })
        self.assertEqual(res2.status_code, 201)
        self.place2_id = res2.get_json()['place']['id']

        res3 = self.app.post(f'/api/meetings/{self.meeting_id}/places', json={
            'place_name': '분위기 좋은 카페',
            'category': '☕ 카페'
        })
        self.assertEqual(res3.status_code, 201)
        self.place3_id = res3.get_json()['place']['id']

    def test_01_create_poll_from_scratch(self):
        """1. 투표 내역을 내가 직접 처음부터 만들 수 있는지 검증"""
        # Create a brand new poll from scratch
        res = self.app.post(f'/api/meetings/{self.meeting_id}/polls', json={
            'title': '1차 저녁 어디서 먹을까요?',
            'description': '고깃집 vs 초밥집 중 선택',
            'selection_type': 'single',
            'candidate_ids': [self.place1_id, self.place2_id],
            'custom_options': ['배달 시켜먹기']
        }, headers={'X-Host-Token': self.host_token})

        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertTrue(data['success'])
        poll_id = data['poll_id']

        # Verify meeting details contains this poll
        m_res = self.app.get(f'/api/meetings/{self.meeting_id}')
        m_data = m_res.get_json()['meeting']
        polls = m_data['polls']
        created_poll = next((p for p in polls if p['id'] == poll_id), None)
        self.assertIsNotNone(created_poll)
        self.assertEqual(created_poll['title'], '1차 저녁 어디서 먹을까요?')
        self.assertEqual(created_poll['selection_type'], 'single')
        self.assertEqual(len(created_poll['candidate_ids']), 2)
        self.assertEqual(len(created_poll['custom_options']), 1)
        self.assertEqual(created_poll['custom_options'][0]['text'], '배달 시켜먹기')

    def test_02_multiple_simultaneous_polls(self):
        """3. 여러개의 투표를 한번에 진행할 수 있는지 검증"""
        # Create Poll 1: 1차 식사
        res1 = self.app.post(f'/api/meetings/{self.meeting_id}/polls', json={
            'title': '1차 식사 장소 투표',
            'selection_type': 'single',
            'candidate_ids': [self.place1_id, self.place2_id]
        })
        poll1_id = res1.get_json()['poll_id']

        # Create Poll 2: 2차 카페
        res2 = self.app.post(f'/api/meetings/{self.meeting_id}/polls', json={
            'title': '2차 카페 장소 투표',
            'selection_type': 'multiple',
            'candidate_ids': [self.place3_id],
            'custom_options': ['포켓볼장 가기']
        })
        poll2_id = res2.get_json()['poll_id']

        # Cast vote on Poll 1
        v1 = self.app.post(f'/api/meetings/{self.meeting_id}/polls/{poll1_id}/vote', json={
            'place_id': self.place1_id,
            'participant_id': 'user_kim',
            'participant_name': '김민수'
        })
        self.assertTrue(v1.get_json()['success'])

        # Cast vote on Poll 2
        v2 = self.app.post(f'/api/meetings/{self.meeting_id}/polls/{poll2_id}/vote', json={
            'place_id': self.place3_id,
            'participant_id': 'user_kim',
            'participant_name': '김민수'
        })
        self.assertTrue(v2.get_json()['success'])

        # Check meeting state: both polls should reflect votes independently
        m_res = self.app.get(f'/api/meetings/{self.meeting_id}', headers={'X-Participant-Id': 'user_kim'})
        polls = m_res.get_json()['meeting']['polls']
        p1 = next(p for p in polls if p['id'] == poll1_id)
        p2 = next(p for p in polls if p['id'] == poll2_id)

        self.assertEqual(p1['my_votes'], [self.place1_id])
        self.assertEqual(p2['my_votes'], [self.place3_id])
        self.assertEqual(p1['vote_counts'].get(self.place1_id), 1)
        self.assertEqual(p2['vote_counts'].get(self.place3_id), 1)

    def test_03_batch_category_selection_and_options_add(self):
        """2 & 4. 카테고리 일괄 투표 및 선택지 추가 검증"""
        # Create multiple choice poll
        res = self.app.post(f'/api/meetings/{self.meeting_id}/polls', json={
            'title': '다수결 투표',
            'selection_type': 'multiple',
            'candidate_ids': [self.place1_id, self.place2_id, self.place3_id]
        })
        poll_id = res.get_json()['poll_id']

        # Add custom option via options API
        opt_res = self.app.post(f'/api/meetings/{self.meeting_id}/polls/{poll_id}/options', json={
            'type': 'custom',
            'text': '야외 피크닉'
        })
        self.assertEqual(opt_res.status_code, 201)

        # Batch vote in category '🍽️ 식사' (place1, place2)
        for pid in [self.place1_id, self.place2_id]:
            self.app.post(f'/api/meetings/{self.meeting_id}/polls/{poll_id}/vote', json={
                'place_id': pid,
                'participant_id': 'user_batch',
                'participant_name': '일괄참여자',
                'mode': 'multiple'
            })

        m_res = self.app.get(f'/api/meetings/{self.meeting_id}', headers={'X-Participant-Id': 'user_batch'})
        poll = next(p for p in m_res.get_json()['meeting']['polls'] if p['id'] == poll_id)
        self.assertIn(self.place1_id, poll['my_votes'])
        self.assertIn(self.place2_id, poll['my_votes'])
        self.assertNotIn(self.place3_id, poll['my_votes'])

    def test_04_delete_closed_poll(self):
        """마감된 투표도 정상적으로 삭제될 수 있는지 검증"""
        # 1. 새 투표 생성
        res = self.app.post(f'/api/meetings/{self.meeting_id}/polls', json={
            'title': '마감 테스트 투표',
            'selection_type': 'single',
            'candidate_ids': [self.place1_id]
        })
        self.assertEqual(res.status_code, 201)
        poll_id = res.get_json()['poll_id']

        # 2. 투표 마감 처리 (PATCH)
        close_res = self.app.patch(f'/api/meetings/{self.meeting_id}/polls/{poll_id}/status', headers={
            'X-Host-Token': self.host_token
        })
        self.assertEqual(close_res.status_code, 200)
        self.assertTrue(close_res.get_json()['is_closed'])

        # 3. 마감된 투표 삭제 (DELETE)
        del_res = self.app.delete(f'/api/meetings/{self.meeting_id}/polls/{poll_id}', headers={
            'X-Host-Token': self.host_token
        })
        self.assertEqual(del_res.status_code, 200)
        self.assertTrue(del_res.get_json()['success'])

        # 4. 삭제 확인
        m_res = self.app.get(f'/api/meetings/{self.meeting_id}')
        polls = m_res.get_json()['meeting']['polls']
        self.assertIsNone(next((p for p in polls if p['id'] == poll_id), None))

    def test_05_reopen_poll_and_create_poll_in_confirmed_meeting(self):
        """일정 확정된 모임에서도 투표 재오픈 및 신규 투표 생성/참여가 가능한지 검증"""
        # 1. 초기 투표 생성
        res = self.app.post(f'/api/meetings/{self.meeting_id}/polls', json={
            'title': '기존 투표',
            'selection_type': 'single',
            'candidate_ids': [self.place1_id]
        })
        self.assertEqual(res.status_code, 201)
        old_poll_id = res.get_json()['poll_id']

        # 2. 모임 일정 확정 (기존 투표는 일단 마감 처리됨)
        confirm_res = self.app.post(f'/api/meetings/{self.meeting_id}/confirm', json={
            'place_id': self.place1_id,
            'schedule': [{'round_title': '1차 식사', 'place_id': self.place1_id}]
        }, headers={'X-Host-Token': self.host_token})
        self.assertEqual(confirm_res.status_code, 200)

        # 3. 기존 투표 재오픈 (PATCH)
        reopen_res = self.app.patch(f'/api/meetings/{self.meeting_id}/polls/{old_poll_id}/status', headers={
            'X-Host-Token': self.host_token
        })
        self.assertEqual(reopen_res.status_code, 200)
        self.assertFalse(reopen_res.get_json()['is_closed'])

        # get_meeting에서도 확정 모임 상태와 무관하게 투표 자체의 is_closed가 False인지 확인
        m_res = self.app.get(f'/api/meetings/{self.meeting_id}')
        polls = m_res.get_json()['meeting']['polls']
        p_old = next(p for p in polls if p['id'] == old_poll_id)
        self.assertFalse(p_old['is_closed'])

        # 4. 확정 모임에서 새 투표 추가 생성
        future_deadline = (datetime.now() + timedelta(days=2)).strftime('%Y-%m-%d 23:59')
        new_poll_res = self.app.post(f'/api/meetings/{self.meeting_id}/polls', json={
            'title': '2차 뒤풀이 투표',
            'selection_type': 'single',
            'candidate_ids': [self.place2_id, self.place3_id],
            'deadline': future_deadline
        }, headers={'X-Host-Token': self.host_token})
        self.assertEqual(new_poll_res.status_code, 201)
        new_poll_id = new_poll_res.get_json()['poll_id']

        # 새 투표의 is_closed는 확정 모임이더라도 False여야 함
        m_res2 = self.app.get(f'/api/meetings/{self.meeting_id}')
        polls2 = m_res2.get_json()['meeting']['polls']
        p_new = next(p for p in polls2 if p['id'] == new_poll_id)
        self.assertFalse(p_new['is_closed'])

        # 5. 새 투표에 참여(투표) 성공 검증
        vote_res = self.app.post(f'/api/meetings/{self.meeting_id}/polls/{new_poll_id}/vote', json={
            'place_id': self.place2_id,
            'participant_id': 'user_after_confirm',
            'participant_name': '확정후참여자'
        })
        self.assertEqual(vote_res.status_code, 200)
        self.assertTrue(vote_res.get_json()['success'])

if __name__ == '__main__':
    unittest.main()
