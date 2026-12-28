import unittest
import json
from app import app, load_data, save_data

class FullScenarioTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

    def test_full_allmeet_flow(self):
        # 1. 모임 생성 (S-01)
        res = self.app.post('/api/meetings', json={
            'meeting_name': '2026 서비스기획 뒷풀이',
            'meeting_time': '금요일 저녁 7시'
        })
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        meeting_id = data['meeting_id']
        host_token = data['host_token']

        # 2. 장소 등록 (S-02 수동 및 카테고리)
        p1_res = self.app.post(f'/api/meetings/{meeting_id}/places', json={
            'place_name': '을지로 삼겹살골목',
            'category': '🍽️ 식사',
            'lat': 37.5665,
            'lng': 126.9780,
            'memo': '모임 추천 맛집'
        })
        self.assertEqual(p1_res.status_code, 201)
        p1_id = p1_res.get_json()['place']['id']

        p2_res = self.app.post(f'/api/meetings/{meeting_id}/places', json={
            'place_name': '힙지로 와인바 루프탑',
            'category': '🍺 2차/주점',
            'lat': 37.5670,
            'lng': 126.9790,
            'memo': '2차 장소로 적합'
        })
        self.assertEqual(p2_res.status_code, 201)
        p2_id = p2_res.get_json()['place']['id']

        # 3. 투표 참여 (참여자 닉네임과 함께 투표)
        v_res = self.app.post(f'/api/meetings/{meeting_id}/vote', json={
            'place_id': p1_id,
            'participant_id': 'user-minsu',
            'participant_name': '민수(총무)'
        })
        self.assertEqual(v_res.status_code, 200)

        # 4. 주최자 직권 Pick 또는 시간표 확정 (S-03)
        sch_res = self.app.post(
            f'/api/meetings/{meeting_id}/confirm',
            headers={'X-Host-Token': host_token},
            json={
                'schedule': [
                    {
                        'round_title': '1차 식사',
                        'time_slot': '19:00 - 21:00',
                        'place_id': p1_id,
                        'place_name': '을지로 삼겹살골목',
                        'category': '🍽️ 식사',
                        'address': '서울 중구 을지로',
                        'memo': '예약 완료'
                    },
                    {
                        'round_title': '2차 가벼운 한잔',
                        'time_slot': '21:15 - 23:00',
                        'place_id': p2_id,
                        'place_name': '힙지로 와인바 루프탑',
                        'category': '🍺 2차/주점',
                        'address': '서울 중구 을지로 루프탑',
                        'memo': '자유 참석'
                    }
                ]
            }
        )
        self.assertEqual(sch_res.status_code, 200)

        # 모임 데이터 검증
        get_res = self.app.get(f'/api/meetings/{meeting_id}')
        m_data = get_res.get_json()['meeting']
        self.assertEqual(m_data['status'], 'confirmed')
        self.assertEqual(len(m_data['confirmed_schedule']), 2)
        self.assertEqual(m_data['meeting_time'], '금요일 저녁 7시')
        self.assertIn('민수(총무)', m_data['participants'])

        # 5. 차수별 1/N 정산 (S-04)
        settle_res = self.app.post(
            f'/api/meetings/{meeting_id}/settlement',
            headers={'X-Host-Token': host_token},
            json={
                'account_number': '카카오뱅크 3333-01-1234567 (예금주: 민수)',
                'rounds': [
                    {
                        'round_title': '1차 삼겹살',
                        'expense': 120000,
                        'attendees': ['민수(총무)', '지은', '철수', '영희']
                    },
                    {
                        'round_title': '2차 와인바',
                        'expense': 60000,
                        'attendees': ['민수(총무)', '지은', '철수']
                    }
                ]
            }
        )
        self.assertEqual(settle_res.status_code, 200)
        s_data = settle_res.get_json()['settlement']
        self.assertEqual(s_data['total_expense'], 180000)
        self.assertEqual(len(s_data['rounds']), 2)
        self.assertEqual(s_data['rounds'][0]['amount_per_person'], 30000) # 120000 / 4
        self.assertEqual(s_data['rounds'][1]['amount_per_person'], 20000) # 60000 / 3

if __name__ == '__main__':
    unittest.main()
