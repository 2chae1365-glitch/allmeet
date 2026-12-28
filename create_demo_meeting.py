import os
import json
import datetime
import db

def create_capstone_meeting():
    meeting_id = 'capstone2026'
    host_token = 'host_capstone2026'
    host_user_id = 'user_2ab0b076b8'
    now_str = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    meeting_dict = {
        'id': meeting_id,
        'title': '🎉 2026 서비스기획 캡스톤 최종 발표 & 종강 뒤풀이',
        'meeting_name': '🎉 2026 서비스기획 캡스톤 최종 발표 & 종강 뒤풀이',
        'meeting_time': '2026-12-23(수) 18:00 ~ 22:00',
        'time': '2026-12-23(수) 18:00 ~ 22:00',
        'host_nickname': '이채원',
        'host_name': '이채원',
        'host_token': host_token,
        'host_user_id': host_user_id,
        'password': 'demo',
        'require_approval': False,
        'status': 'confirmed',
        'created_at': now_str,
        'participants': ['이채원', '김민수', '박지은', '정우성', '최유나'],
        'categories': ['🍽️ 식사', '☕ 카페', '🎳 볼링', '🍻 주점', '🎯 놀거리'],
        'confirmed_datetime': '2026-12-23(수) 18:00 ~ 22:00',
        'confirmed_place': {
            'id': 'place-capstone-1',
            'place_name': '카츠왕 시청역점',
            'category': '🍽️ 식사',
            'road_address_name': '서울 중구 세종대로 82',
            'lat': 37.563503,
            'lng': 126.976829,
            'y': 37.563503,
            'x': 126.976829,
            'memo': '1차 회식 단체 룸 예약 완료 (8인석)',
            'link': 'https://map.naver.com/p/search/카츠왕%20시청역점'
        },
        'candidate_places': [
            {
                'id': 'place-capstone-1',
                'place_name': '카츠왕 시청역점',
                'name': '카츠왕 시청역점',
                'category': '🍽️ 식사',
                'road_address_name': '서울 중구 세종대로 82',
                'lat': 37.563503,
                'lng': 126.976829,
                'y': 37.563503,
                'x': 126.976829,
                'vote_count': 5,
                'votes': ['이채원', '김민수', '박지은', '정우성', '최유나'],
                'memo': '1차 회식 단체 룸 예약 완료 (8인석)',
                'link': 'https://map.naver.com/p/search/카츠왕%20시청역점',
                'creator': '이채원',
                'is_voting_target': True,
                'is_confirmed': True
            },
            {
                'id': 'place-capstone-2',
                'place_name': '스매싱볼 락볼링장 종로점',
                'name': '스매싱볼 락볼링장 종로점',
                'category': '🎳 볼링',
                'road_address_name': '서울 종로구 종로 19',
                'lat': 37.570212,
                'lng': 126.982421,
                'y': 37.570212,
                'x': 126.982421,
                'vote_count': 5,
                'votes': ['이채원', '김민수', '박지은', '정우성', '최유나'],
                'memo': '2차 종강 기념 팀 대항 락볼링',
                'link': 'https://map.naver.com/p/search/스매싱볼%20종로',
                'creator': '김민수',
                'is_voting_target': True,
                'is_confirmed': True
            },
            {
                'id': 'place-capstone-3',
                'place_name': '블루보틀 광화문 카페',
                'name': '블루보틀 광화문 카페',
                'category': '☕ 카페',
                'road_address_name': '서울 종로구 청계천로 11',
                'lat': 37.569421,
                'lng': 126.977812,
                'y': 37.569421,
                'x': 126.977812,
                'vote_count': 3,
                'votes': ['이채원', '박지은', '최유나'],
                'memo': '발표 전 최종 리허설 미팅 & 디저트 후보',
                'link': 'https://map.naver.com/p/search/블루보틀%20광화문',
                'creator': '박지은',
                'is_voting_target': True,
                'is_confirmed': False
            },
            {
                'id': 'place-capstone-4',
                'place_name': '생활맥주 광화문점',
                'name': '생활맥주 광화문점',
                'category': '🍻 주점',
                'road_address_name': '서울 종로구 삼봉로 81',
                'lat': 37.572115,
                'lng': 126.981124,
                'y': 37.572115,
                'x': 126.981124,
                'vote_count': 2,
                'votes': ['김민수', '정우성'],
                'memo': '3차 가볍게 한 잔 치맥 후보',
                'link': 'https://map.naver.com/p/search/생활맥주%20광화문',
                'creator': '정우성',
                'is_voting_target': True,
                'is_confirmed': False
            },
            {
                'id': 'place-capstone-5',
                'place_name': '광화문국밥',
                'name': '광화문국밥',
                'category': '🍽️ 식사',
                'road_address_name': '서울 중구 세종대로21길 53',
                'lat': 37.568603,
                'lng': 126.975412,
                'y': 37.568603,
                'x': 126.975412,
                'vote_count': 4,
                'votes': ['이채원', '김민수', '박지은', '최유나'],
                'memo': '미쉐린 빕구르망 맑은 돼지국밥 & 소립제육 수육 맛집',
                'link': 'https://map.naver.com/p/search/광화문국밥',
                'creator': '최유나',
                'is_voting_target': True,
                'is_confirmed': False
            },
            {
                'id': 'place-capstone-6',
                'place_name': '풍년옥 종로점',
                'name': '풍년옥 종로점',
                'category': '🍽️ 식사',
                'road_address_name': '서울 종로구 종로14길 16',
                'lat': 37.569812,
                'lng': 126.986214,
                'y': 37.569812,
                'x': 126.986214,
                'vote_count': 3,
                'votes': ['김민수', '정우성', '최유나'],
                'memo': '종로 30년 전통 칼칼한 닭볶음탕 & 볶음밥 회식 성지',
                'link': 'https://map.naver.com/p/search/풍년옥',
                'creator': '김민수',
                'is_voting_target': True,
                'is_confirmed': False
            },
            {
                'id': 'place-capstone-7',
                'place_name': '영락골뱅이 을지로점',
                'name': '영락골뱅이 을지로점',
                'category': '🍻 주점',
                'road_address_name': '서울 중구 수표로 52',
                'lat': 37.566120,
                'lng': 126.989215,
                'y': 37.566120,
                'x': 126.989215,
                'vote_count': 4,
                'votes': ['이채원', '김민수', '정우성', '최유나'],
                'memo': '을지로 원조 골뱅이무침 & 따끈한 계란말이 무한리필',
                'link': 'https://map.naver.com/p/search/영락골뱅이',
                'creator': '이채원',
                'is_voting_target': True,
                'is_confirmed': False
            },
            {
                'id': 'place-capstone-8',
                'place_name': '철길부산집 종각점',
                'name': '철길부산집 종각점',
                'category': '🍻 주점',
                'road_address_name': '서울 종로구 우정국로2길 21',
                'lat': 37.569915,
                'lng': 126.983512,
                'y': 37.569915,
                'x': 126.983512,
                'vote_count': 3,
                'votes': ['이채원', '박지은', '정우성'],
                'memo': '프리미엄 수제 어묵모둠 & 사케/하이볼 분위기 주점',
                'link': 'https://map.naver.com/p/search/철길부산집%20종각점',
                'creator': '박지은',
                'is_voting_target': True,
                'is_confirmed': False
            }
        ],
        'confirmed_schedule': [
            {
                'id': 'SCH-CAP-1',
                'round_title': '1차',
                'time': '18:00',
                'place_id': 'place-capstone-1',
                'place_name': '카츠왕 시청역점',
                'category': '🍽️ 식사',
                'memo': '최종 발표 성공 축하 저녁 회식 (5인 전원 참석)'
            },
            {
                'id': 'SCH-CAP-2',
                'round_title': '2차',
                'time': '20:15',
                'place_id': 'place-capstone-2',
                'place_name': '스매싱볼 락볼링장 종로점',
                'category': '🎳 볼링',
                'memo': '종강 기념 락볼링 대결 (간식/음료)'
            }
        ],
        'polls': [
            {
                'id': 'poll-capstone-1',
                'title': '1차 회식 & 2차 후보 장소 투표',
                'selection_type': 'multiple',
                'is_closed': True,
                'candidate_ids': [
                    'place-capstone-1', 'place-capstone-2', 'place-capstone-3', 'place-capstone-4',
                    'place-capstone-5', 'place-capstone-6', 'place-capstone-7', 'place-capstone-8'
                ],
                'votes': {
                    '이채원': ['place-capstone-1', 'place-capstone-2', 'place-capstone-3', 'place-capstone-5', 'place-capstone-7', 'place-capstone-8'],
                    '김민수': ['place-capstone-1', 'place-capstone-2', 'place-capstone-4', 'place-capstone-5', 'place-capstone-6', 'place-capstone-7'],
                    '박지은': ['place-capstone-1', 'place-capstone-2', 'place-capstone-3', 'place-capstone-5', 'place-capstone-8'],
                    '정우성': ['place-capstone-1', 'place-capstone-2', 'place-capstone-4', 'place-capstone-6', 'place-capstone-7', 'place-capstone-8'],
                    '최유나': ['place-capstone-1', 'place-capstone-2', 'place-capstone-3', 'place-capstone-5', 'place-capstone-6', 'place-capstone-7']
                }
            }
        ],
        'date_poll': {
            'candidate_dates': ['2026-12-23', '2026-12-24', '2026-12-26'],
            'time_range_start': '16:00',
            'time_range_end': '22:00',
            'slot_interval_minutes': 60,
            'is_closed': True,
            'confirmed_slot': '2026-12-23 18:00 ~ 20:00',
            'confirmed_info': {
                'date': '2026-12-23',
                'start_time': '18:00',
                'end_time': '20:00',
                'available_count': 5,
                'total_count': 5,
                'available_nicknames': ['이채원', '김민수', '박지은', '정우성', '최유나']
            },
            'participants': {
                '이채원': {
                    'slots': [
                        '2026-12-23 18:00', '2026-12-23 19:00', '2026-12-23 20:00',
                        '2026-12-24 18:00', '2026-12-24 19:00',
                        '2026-12-26 17:00', '2026-12-26 18:00'
                    ],
                    'updated_at': now_str
                },
                '김민수': {
                    'slots': [
                        '2026-12-23 18:00', '2026-12-23 19:00', '2026-12-23 20:00',
                        '2026-12-24 18:00',
                        '2026-12-26 18:00'
                    ],
                    'updated_at': now_str
                },
                '박지은': {
                    'slots': [
                        '2026-12-23 17:00', '2026-12-23 18:00', '2026-12-23 19:00', '2026-12-23 20:00',
                        '2026-12-24 18:00', '2026-12-24 19:00'
                    ],
                    'updated_at': now_str
                },
                '정우성': {
                    'slots': [
                        '2026-12-23 18:00', '2026-12-23 19:00', '2026-12-23 20:00', '2026-12-23 21:00'
                    ],
                    'updated_at': now_str
                },
                '최유나': {
                    'slots': [
                        '2026-12-23 18:00', '2026-12-23 19:00', '2026-12-23 20:00',
                        '2026-12-24 17:00', '2026-12-24 18:00', '2026-12-24 19:00'
                    ],
                    'updated_at': now_str
                }
            }
        },
        'settlement': {
            'total_expense': 185000,
            'attendee_count': 5,
            'amount_per_person': 37000,
            'bank_name': '카카오뱅크',
            'account_number': '3333-12-3456789',
            'account_holder': '이채원',
            'rounds': [
                {
                    'round_no': 1,
                    'round_title': '1차 카츠왕 시청역점',
                    'expense': 120000,
                    'bank_name': '카카오뱅크',
                    'account_number': '3333-12-3456789',
                    'account_holder': '이채원',
                    'attendees': ['이채원', '김민수', '박지은', '정우성', '최유나'],
                    'attendee_count': 5,
                    'amount_per_person': 24000,
                    'items': [
                        {
                            'item_name': '모듬 카츠 정식 5인분',
                            'item_price': 100000,
                            'item_quantity': 1,
                            'assigned_members': ['이채원', '김민수', '박지은', '정우성', '최유나']
                        },
                        {
                            'item_name': '치즈 카츠 추가 & 음료',
                            'item_price': 20000,
                            'item_quantity': 1,
                            'assigned_members': ['이채원', '김민수', '박지은', '정우성', '최유나']
                        }
                    ],
                    'receipt_img_url': ''
                },
                {
                    'round_no': 2,
                    'round_title': '2차 락볼링장',
                    'expense': 65000,
                    'bank_name': '카카오뱅크',
                    'account_number': '3333-12-3456789',
                    'account_holder': '이채원',
                    'attendees': ['이채원', '김민수', '박지은', '정우성', '최유나'],
                    'attendee_count': 5,
                    'amount_per_person': 13000,
                    'items': [
                        {
                            'item_name': '볼링 2게임 (5인)',
                            'item_price': 50000,
                            'item_quantity': 1,
                            'assigned_members': ['이채원', '김민수', '박지은', '정우성', '최유나']
                        },
                        {
                            'item_name': '볼링화 대여료 & 음료',
                            'item_price': 15000,
                            'item_quantity': 1,
                            'assigned_members': ['이채원', '김민수', '박지은', '정우성', '최유나']
                        }
                    ],
                    'receipt_img_url': ''
                }
            ],
            'member_states': {
                '이채원': {
                    'calculated_amount': 37000,
                    'transfer_status': 'CONFIRMED',
                    'sent_at': now_str,
                    'confirmed_at': now_str,
                    'rounds': ['1차 카츠왕 시청역점', '2차 락볼링장']
                },
                '김민수': {
                    'calculated_amount': 37000,
                    'transfer_status': 'CONFIRMED',
                    'sent_at': now_str,
                    'confirmed_at': now_str,
                    'rounds': ['1차 카츠왕 시청역점', '2차 락볼링장']
                },
                '박지은': {
                    'calculated_amount': 37000,
                    'transfer_status': 'CONFIRMED',
                    'sent_at': now_str,
                    'confirmed_at': now_str,
                    'rounds': ['1차 카츠왕 시청역점', '2차 락볼링장']
                },
                '최유나': {
                    'calculated_amount': 37000,
                    'transfer_status': 'CONFIRMED',
                    'sent_at': now_str,
                    'confirmed_at': now_str,
                    'rounds': ['1차 카츠왕 시청역점', '2차 락볼링장']
                },
                '정우성': {
                    'calculated_amount': 37000,
                    'transfer_status': 'PENDING',
                    'sent_at': None,
                    'confirmed_at': None,
                    'rounds': ['1차 카츠왕 시청역점', '2차 락볼링장']
                }
            },
            'updated_at': now_str
        }
    }

    db.save_meeting(meeting_id, meeting_dict)

    # Also update demo-settlement so /demo, /demo/meeting, /demo/host, /demo/guest reflect capstone demo
    demo_dict = dict(meeting_dict)
    demo_dict['id'] = 'demo-settlement'
    demo_dict['host_token'] = 'demo-host-token'
    db.save_meeting('demo-settlement', demo_dict)

    # Assign group to meeting
    with db.get_connection() as conn:
        c = conn.cursor()
        c.execute("SELECT id FROM user_custom_groups WHERE user_id = ? AND group_name = '캡스톤/수업'", (host_user_id,))
        row = c.fetchone()
        if not row:
            c.execute("INSERT INTO user_custom_groups (user_id, group_name, created_at) VALUES (?, '캡스톤/수업', ?)", (host_user_id, now_str))
        
        c.execute("DELETE FROM user_meeting_groups WHERE user_id = ? AND meeting_id = ?", (host_user_id, meeting_id))
        c.execute("INSERT INTO user_meeting_groups (user_id, meeting_id, group_name, created_at) VALUES (?, ?, '캡스톤/수업', ?)", (host_user_id, meeting_id, now_str))
        conn.commit()

    print("Created capstone2026 successfully!")

if __name__ == '__main__':
    create_capstone_meeting()
