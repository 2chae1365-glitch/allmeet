import unittest
import json
import os
from unittest.mock import patch, MagicMock
from app import app, DATA_FILE, ensure_data_file

class AllMeetExtendedTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
        ensure_data_file()

    def test_01_parse_place_url_mock(self):
        # 네이버/카카오 URL 파싱 모킹 테스트
        mock_html = """
        <html>
            <head>
                <meta property="og:title" content="맛있는 삼겹살집 : 네이버 플레이스" />
                <meta property="og:description" content="서울 강남구 역삼동 123-45 맛집 삼겹살 전문점" />
            </head>
            <body></body>
        </html>
        """
        with patch('requests.get') as mock_get:
            mock_resp = MagicMock()
            mock_resp.url = 'https://naver.me/mock123'
            mock_resp.text = mock_html
            mock_resp.ok = True
            mock_resp.status_code = 200
            mock_get.return_value = mock_resp

            res = self.app.post('/api/parse-place-url', json={'url': 'https://naver.me/mock123'})
            self.assertEqual(res.status_code, 200)
            data = json.loads(res.data)
            self.assertTrue(data['success'])
            self.assertEqual(data['place_name'], '맛있는 삼겹살집')

    def test_02_add_place_with_category_and_geo(self):
        # 모임 생성
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '카테고리 테스트'}).data)
        m_id = m_data['meeting_id']

        # 카테고리와 좌표를 포함한 장소 등록
        res = self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '블루보틀 강남',
            'address': '서울시 강남구 테헤란로 129',
            'category': '☕ 카페',
            'lat': 37.498,
            'lng': 127.028
        })
        self.assertEqual(res.status_code, 201)
        p = json.loads(res.data)['place']
        self.assertEqual(p['category'], '☕ 카페')
        self.assertEqual(p['lat'], 37.498)
        self.assertEqual(p['lng'], 127.028)

    def test_03_update_category(self):
        # 모임 생성 및 장소 등록
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '유형 변경 모임'}).data)
        m_id = m_data['meeting_id']

        p = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '강남 볼링장',
            'category': '기타'
        }).data)['place']

        # 장소 유형 변경: '기타' -> '🎯 놀거리'
        patch_res = self.app.patch(f'/api/meetings/{m_id}/places/{p["id"]}/category', json={
            'category': '🎯 놀거리'
        })
        self.assertEqual(patch_res.status_code, 200)
        p_updated = json.loads(patch_res.data)
        self.assertEqual(p_updated['category'], '🎯 놀거리')

        # 모임 조회하여 변경 상태 검증
        meeting = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        target = next(item for item in meeting['candidate_places'] if item['id'] == p['id'])
        self.assertEqual(target['category'], '🎯 놀거리')

    def test_04_delete_candidate_place(self):
        # 1. 모임 생성
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '장소 삭제 테스트'}).data)
        m_id = m_data['meeting_id']

        # 2. 후보 장소 등록
        p1 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '삭제할 장소 A',
            'category': '☕ 카페'
        }).data)['place']

        p2 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '남겨둘 장소 B',
            'category': '🍽️ 식사'
        }).data)['place']

        # 3. p1에 투표
        self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p1['id'],
            'participant_id': 'user_tester_1'
        })

        # 4. p1 삭제
        del_res = self.app.delete(f'/api/meetings/{m_id}/places/{p1["id"]}')
        self.assertEqual(del_res.status_code, 200)
        self.assertTrue(json.loads(del_res.data)['success'])

        # 5. 모임 조회하여 p1이 없고 투표도 정리되었는지 확인
        meeting = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        place_ids = [p['id'] for p in meeting['candidate_places']]
        self.assertNotIn(p1['id'], place_ids)
        self.assertIn(p2['id'], place_ids)
        self.assertEqual(meeting['total_voters'], 0)

    def test_05_category_crud(self):
        # 1. 모임 생성
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '카테고리 CRUD 모임'}).data)
        m_id = m_data['meeting_id']

        # 2. 새 카테고리 추가
        add_res = self.app.post(f'/api/meetings/{m_id}/categories', json={'category': '🎲 보드게임'})
        self.assertEqual(add_res.status_code, 201)
        cats = json.loads(add_res.data)['categories']
        self.assertIn('🎲 보드게임', cats)

        # 3. 해당 카테고리로 장소 등록
        p = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '레드버튼 강남점',
            'category': '🎲 보드게임'
        }).data)['place']
        self.assertEqual(p['category'], '🎲 보드게임')

        # 4. 카테고리 이름 수정: '🎲 보드게임' -> '🎯 보드카페'
        patch_res = self.app.patch(f'/api/meetings/{m_id}/categories', json={
            'old_category': '🎲 보드게임',
            'new_category': '🎯 보드카페'
        })
        self.assertEqual(patch_res.status_code, 200)
        updated_cats = json.loads(patch_res.data)['categories']
        self.assertIn('🎯 보드카페', updated_cats)
        self.assertNotIn('🎲 보드게임', updated_cats)

        # 장소의 카테고리도 변경되었는지 검증
        meeting = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        target_place = next(x for x in meeting['candidate_places'] if x['id'] == p['id'])
        self.assertEqual(target_place['category'], '🎯 보드카페')

        # 5. 카테고리 삭제: '🎯 보드카페' 삭제 시 장소는 '기타'로 자동 재분류
        del_res = self.app.delete(f'/api/meetings/{m_id}/categories', json={
            'category': '🎯 보드카페'
        })
        self.assertEqual(del_res.status_code, 200)
        del_cats = json.loads(del_res.data)['categories']
        self.assertNotIn('🎯 보드카페', del_cats)

        # 장소가 '기타'로 변경되었는지 검증
        meeting_after = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        target_place_after = next(x for x in meeting_after['candidate_places'] if x['id'] == p['id'])
        self.assertEqual(target_place_after['category'], '기타')

    def test_06_voting_target_toggle(self):
        # 모임 생성 및 후보 장소 2개 등록
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '투표 대상 지정 테스트'}).data)
        m_id = m_data['meeting_id']
        token = m_data['host_token']

        p1 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '장소 1'}).data)['place']
        p2 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '장소 2'}).data)['place']

        # 기본값: 둘 다 is_voting_target == True
        self.assertTrue(p1.get('is_voting_target', True))
        self.assertTrue(p2.get('is_voting_target', True))

        # 주최자가 장소 1을 투표 대상에서 제외 (is_voting_target = False)
        toggle_res = self.app.patch(
            f'/api/meetings/{m_id}/places/{p1["id"]}/voting-target',
            headers={'X-Host-Token': token},
            json={'is_voting_target': False}
        )
        self.assertEqual(toggle_res.status_code, 200)
        p1_updated = json.loads(toggle_res.data)['place']
        self.assertFalse(p1_updated['is_voting_target'])

        # 투표 대상이 아닌 장소 1에 투표 시도 -> 실패 (400)
        vote_res = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p1['id'],
            'participant_id': 'user_tester_v'
        })
        self.assertEqual(vote_res.status_code, 400)

        # 투표 대상인 장소 2에 투표 시도 -> 성공 (200)
        vote_res2 = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p2['id'],
            'participant_id': 'user_tester_v'
        })
        self.assertEqual(vote_res2.status_code, 200)

    def test_07_place_memo(self):
        # 메모 등록 및 수정 테스트
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '메모 테스트'}).data)
        m_id = m_data['meeting_id']

        # 장소 등록 시 메모 포함
        p = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={
            'place_name': '분위기 좋은 카페',
            'memo': '조용하고 콘센트 많음'
        }).data)['place']
        self.assertEqual(p.get('memo'), '조용하고 콘센트 많음')

        # 메모 단독 수정
        edit_res = self.app.patch(f'/api/meetings/{m_id}/places/{p["id"]}/memo', json={
            'memo': '예약 필수! 2층 테라스 추천'
        })
        self.assertEqual(edit_res.status_code, 200)
        p_updated = json.loads(edit_res.data)['place']
        self.assertEqual(p_updated['memo'], '예약 필수! 2층 테라스 추천')

    def test_08_timetable_confirmation(self):
        # 시간표 기반 다중 모임 장소 확정 및 재조정 테스트
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '시간표 확정 모임'}).data)
        m_id = m_data['meeting_id']
        token = m_data['host_token']

        p1 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '1차 맛집'}).data)['place']
        p2 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '2차 카페'}).data)['place']

        # 시간표 일정 확정 요청
        schedule_payload = [
            {'round_label': '1차', 'time_slot': '18:00 - 20:00', 'place_id': p1['id'], 'memo': '예약자 김철수'},
            {'round_label': '2차', 'time_slot': '20:30 - 22:00', 'place_id': p2['id'], 'memo': '디저트 카페'}
        ]
        conf_res = self.app.post(
            f'/api/meetings/{m_id}/confirm',
            headers={'X-Host-Token': token},
            json={'schedule': schedule_payload}
        )
        self.assertEqual(conf_res.status_code, 200)
        meeting = json.loads(conf_res.data)['meeting']
        self.assertEqual(meeting['status'], 'confirmed')
        self.assertEqual(len(meeting['confirmed_schedule']), 2)
        self.assertEqual(meeting['confirmed_schedule'][0]['place_name'], '1차 맛집')
        self.assertEqual(meeting['confirmed_schedule'][1]['place_name'], '2차 카페')

        # 확정 취소 및 재수정 (unconfirm)
        unconf_res = self.app.post(
            f'/api/meetings/{m_id}/unconfirm',
            headers={'X-Host-Token': token}
        )
        self.assertEqual(unconf_res.status_code, 200)
        meeting_unconf = json.loads(unconf_res.data)['meeting']
        self.assertEqual(meeting_unconf['status'], 'voting')

    def test_09_custom_poll_creation_and_status(self):
        # 주최자 투표 내용 직접 생성/설정 및 마감 테스트
        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '커스텀 투표 테스트'}).data)
        m_id = m_data['meeting_id']
        token = m_data['host_token']

        p1 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '맛집 1'}).data)['place']
        p2 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '맛집 2'}).data)['place']
        p3 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '제외할 맛집 3'}).data)['place']

        # 1. 비주최자가 투표 내용 설정 시도 -> 403
        no_auth_res = self.app.post(f'/api/meetings/{m_id}/poll', json={
            'title': '1차 저녁 투표',
            'candidate_ids': [p1['id'], p2['id']]
        })
        self.assertEqual(no_auth_res.status_code, 403)

        # 2. 주최자가 직접 질문, 설명, 후보 목록 지정
        poll_res = self.app.post(f'/api/meetings/{m_id}/poll', headers={'X-Host-Token': token}, json={
            'title': '1차 저녁 어디서 먹을까요?',
            'description': '오늘 18시까지 투표해 주세요!',
            'candidate_ids': [p1['id'], p2['id']],
            'is_closed': False
        })
        self.assertEqual(poll_res.status_code, 200)
        poll = json.loads(poll_res.data)['poll']
        self.assertEqual(poll['title'], '1차 저녁 어디서 먹을까요?')
        self.assertEqual(poll['description'], '오늘 18시까지 투표해 주세요!')
        self.assertEqual(poll['candidate_ids'], [p1['id'], p2['id']])

        # 3. 모임 조회 시 poll 정보 확인
        m_get = json.loads(self.app.get(f'/api/meetings/{m_id}').data)['meeting']
        self.assertEqual(m_get['poll']['title'], '1차 저녁 어디서 먹을까요?')

        # 4. 제외된 후보 p3에 투표 시도 -> 실패
        vote_fail = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p3['id'],
            'participant_id': 'user_tester_poll'
        })
        self.assertEqual(vote_fail.status_code, 400)

        # 5. 포함된 후보 p1에 투표 시도 -> 성공
        vote_ok = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p1['id'],
            'participant_id': 'user_tester_poll'
        })
        self.assertEqual(vote_ok.status_code, 200)

        # 6. 주최자가 투표 마감
        close_res = self.app.patch(f'/api/meetings/{m_id}/poll/status', headers={'X-Host-Token': token}, json={
            'is_closed': True
        })
        self.assertEqual(close_res.status_code, 200)
        self.assertTrue(json.loads(close_res.data)['is_closed'])

        # 7. 마감 후 투표 시도 -> 실패
        vote_closed = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p2['id'],
            'participant_id': 'user_tester_poll_2'
        })
        self.assertEqual(vote_closed.status_code, 400)

        # 8. 주최자가 투표 다시 열기
        reopen_res = self.app.patch(f'/api/meetings/{m_id}/poll/status', headers={'X-Host-Token': token}, json={
            'is_closed': False
        })
        self.assertEqual(reopen_res.status_code, 200)
        self.assertFalse(json.loads(reopen_res.data)['is_closed'])

    def test_10_poll_auto_close_deadline(self):
        # 마감 시간 설정에 따른 투표 자동 마감 동작 검증
        from datetime import datetime, timedelta

        m_data = json.loads(self.app.post('/api/meetings', json={'meeting_name': '자동 마감 테스트'}).data)
        m_id = m_data['meeting_id']
        token = m_data['host_token']

        p1 = json.loads(self.app.post(f'/api/meetings/{m_id}/places', json={'place_name': '자동마감 후보 1'}).data)['place']

        # 1. 과거 시간으로 마감시간을 설정한 경우
        past_deadline = (datetime.now() - timedelta(hours=2)).strftime('%Y-%m-%dT%H:%M')
        poll_res = self.app.post(f'/api/meetings/{m_id}/poll', headers={'X-Host-Token': token}, json={
            'title': '시간제한 투표',
            'deadline': past_deadline,
            'candidate_ids': [p1['id']],
            'is_closed': False
        })
        self.assertEqual(poll_res.status_code, 200)
        poll = json.loads(poll_res.data)['poll']
        # 과거 시간이므로 즉시 자동 마감 처리됨
        self.assertTrue(poll['is_closed'])
        self.assertTrue(poll['auto_closed'])

        # 2. 마감된 투표에 참여 시도 -> 400 거절
        vote_res = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p1['id'],
            'participant_id': 'user_late'
        })
        self.assertEqual(vote_res.status_code, 400)
        self.assertIn('마감', json.loads(vote_res.data)['message'])

        # 3. 주최자가 투표를 다시 여는 경우 (만료된 deadline 초기화 확인)
        reopen_res = self.app.patch(f'/api/meetings/{m_id}/poll/status', headers={'X-Host-Token': token}, json={
            'is_closed': False
        })
        self.assertEqual(reopen_res.status_code, 200)
        reopen_data = json.loads(reopen_res.data)
        self.assertFalse(reopen_data['is_closed'])
        self.assertIsNone(reopen_data['deadline'])

        # 4. 미래 시간으로 마감시간 설정 -> 투표 가능 확인
        future_deadline = (datetime.now() + timedelta(hours=2)).strftime('%Y-%m-%dT%H:%M')
        poll_res2 = self.app.post(f'/api/meetings/{m_id}/poll', headers={'X-Host-Token': token}, json={
            'title': '시간제한 투표2',
            'deadline': future_deadline,
            'candidate_ids': [p1['id']],
            'is_closed': False
        })
        self.assertEqual(poll_res2.status_code, 200)
        poll2 = json.loads(poll_res2.data)['poll']
        self.assertFalse(poll2['is_closed'])

        # 투표 성공
        vote_ok = self.app.post(f'/api/meetings/{m_id}/vote', json={
            'place_id': p1['id'],
            'participant_id': 'user_on_time'
        })
        self.assertEqual(vote_ok.status_code, 200)
        self.assertTrue(json.loads(vote_ok.data)['voted'])

if __name__ == '__main__':
    unittest.main()
