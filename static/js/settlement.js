document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const roleParam = urlParams.get('role');
  const tokenFromUrl = urlParams.get('token') || urlParams.get('host_token');

  let hostToken = '';
  if (tokenFromUrl) {
    localStorage.setItem(`host_token_${MEETING_ID}`, tokenFromUrl);
    hostToken = tokenFromUrl;
  } else {
    hostToken = localStorage.getItem(`host_token_${MEETING_ID}`) || '';
  }
  if (!hostToken) {
    try {
      const recent = JSON.parse(localStorage.getItem('allmeet_recent_meetings') || '[]');
      const match = recent.find(m => m.id === MEETING_ID);
      if (match && match.hostToken) {
        hostToken = match.hostToken;
        localStorage.setItem(`host_token_${MEETING_ID}`, hostToken);
      }
    } catch (e) {}
  }

  const myStoredNick = localStorage.getItem(`guest_nickname_${MEETING_ID}`) || localStorage.getItem('guest_nickname') || '';

  const backToMeetingLink = document.getElementById('backToMeetingLink');
  const roleHeaderBadge = document.getElementById('roleHeaderBadge');
  const settlementRoleSwitcher = document.getElementById('settlementRoleSwitcher');
  const roleTabHostBtn = document.getElementById('roleTabHostBtn');
  const roleTabGuestBtn = document.getElementById('roleTabGuestBtn');
  const guestPreviewBanner = document.getElementById('guestPreviewBanner');
  const returnToHostViewBtn = document.getElementById('returnToHostViewBtn');
  const loadingState = document.getElementById('loadingState');
  const errorState = document.getElementById('errorState');
  const retryLoadBtn = document.getElementById('retryLoadBtn');
  const mainContent = document.getElementById('mainContent');
  
  const meetingTitleText = document.getElementById('meetingTitleText');
  const settlementDateBadge = document.getElementById('settlementDateBadge');
  const totalExpenseSummaryText = document.getElementById('totalExpenseSummaryText');
  const totalAttendeeSummaryText = document.getElementById('totalAttendeeSummaryText');
  const copyShareSummaryBtn = document.getElementById('copyShareSummaryBtn');

  // 참여자 맞춤 송금 카드
  const mySettlementCard = document.getElementById('mySettlementCard');
  const mySettlementCardTitle = document.getElementById('mySettlementCardTitle');
  const selectMyNicknameContainer = document.getElementById('selectMyNicknameContainer');
  const selectMyNicknameLabel = document.getElementById('selectMyNicknameLabel');
  const selectMyNickname = document.getElementById('selectMyNickname');
  const myFixedNicknameBadge = document.getElementById('myFixedNicknameBadge');
  const myNicknameDisplay = document.getElementById('myNicknameDisplay');
  const myRoundsDisplay = document.getElementById('myRoundsDisplay');
  const myBreakdownWrap = document.getElementById('myBreakdownWrap');
  const myAmountText = document.getElementById('myAmountText');
  const myAccountsContainer = document.getElementById('myAccountsContainer');
  const myTransferStatusWrap = document.getElementById('myTransferStatusWrap');
  const myStatusBadge = document.getElementById('myStatusBadge');
  const mySentToggleBtn = document.getElementById('mySentToggleBtn');
  const myStatusNoticeText = document.getElementById('myStatusNoticeText');

  // 주최자 수납 대시보드
  const hostDashboardCard = document.getElementById('hostDashboardCard');
  const confirmedRatioText = document.getElementById('confirmedRatioText');
  const paymentProgressBar = document.getElementById('paymentProgressBar');
  const memberStatusList = document.getElementById('memberStatusList');

  // 대표 계좌 요약 카드
  const accountSummaryCard = document.getElementById('accountSummaryCard');
  const emptyAccountState = document.getElementById('emptyAccountState');
  const accountDisplayBox = document.getElementById('accountDisplayBox');
  const displayBankName = document.getElementById('displayBankName');
  const displayAccountHolder = document.getElementById('displayAccountHolder');
  const displayAccountNumber = document.getElementById('displayAccountNumber');
  const quickCopyNumBtn = document.getElementById('quickCopyNumBtn');
  const quickTossLink = document.getElementById('quickTossLink');
  const copyMasterAccountCleanBtn = document.getElementById('copyMasterAccountCleanBtn');
  const editMasterAccountBtn = document.getElementById('editMasterAccountBtn');
  const openAddAccountBtn = document.getElementById('openAddAccountBtn');
  const masterAccountEditForm = document.getElementById('masterAccountEditForm');
  const cancelEditAccountBtn = document.getElementById('cancelEditAccountBtn');
  const saveMasterAccountBtn = document.getElementById('saveMasterAccountBtn');

  // 차수 목록 및 접기/펼치기 요소
  const roundsCard = document.getElementById('roundsCard');
  const roundsCardHeader = document.getElementById('roundsCardHeader');
  const roundsCardToggleBtn = document.getElementById('roundsCardToggleBtn');
  const roundsCardCollapsibleBody = document.getElementById('roundsCardCollapsibleBody');
  const roundsListContainer = document.getElementById('roundsListContainer');
  const addRoundBtn = document.getElementById('addRoundBtn');

  function openRoundsCard(shouldScroll = false) {
    if (!roundsCardCollapsibleBody) return;
    roundsCardCollapsibleBody.style.display = 'block';
    if (roundsCard) roundsCard.style.padding = '14px 16px';
    if (roundsCardToggleBtn) {
      roundsCardToggleBtn.textContent = '▼ 접기';
    }
    if (shouldScroll) {
      setTimeout(() => {
        const target = saveSettlementBtn || roundsCardCollapsibleBody;
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      }, 120);
    }
  }

  function toggleRoundsCard() {
    if (!roundsCardCollapsibleBody) return;
    const isHidden = roundsCardCollapsibleBody.style.display === 'none';
    if (!isHidden && hasUnsavedChanges) {
      if (!confirm('수정된 세부 정산 내역이 아직 저장되지 않았습니다.\n변경사항을 저장하지 않고 접으시겠습니까?')) {
        return;
      }
    }
    roundsCardCollapsibleBody.style.display = isHidden ? 'block' : 'none';
    if (roundsCard) roundsCard.style.padding = isHidden ? '14px 16px' : '10px 14px';
    if (roundsCardToggleBtn) {
      roundsCardToggleBtn.textContent = isHidden ? '▼ 접기' : '▶ 펼치기';
    }
    if (isHidden) {
      // 카드를 펼쳤을 때 화면/스크롤이 아래로 부드럽게 내려가며 따라오도록 처리
      setTimeout(() => {
        const target = saveSettlementBtn || roundsCardCollapsibleBody;
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      }, 120);
    }
  }

  if (roundsCardToggleBtn) {
    roundsCardToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleRoundsCard();
    });
  }
  if (roundsCardHeader) {
    roundsCardHeader.addEventListener('click', () => {
      toggleRoundsCard();
    });
  }

  // 개인별 요약 테이블
  const personalSummaryCard = document.getElementById('personalSummaryCard');
  const personalSummaryBody = document.getElementById('personalSummaryBody');

  // 대표 계좌 인풋 및 저장 버튼
  const bankSelect = document.getElementById('bankSelect');
  const accountNumberInput = document.getElementById('accountNumberInput');
  const accountHolderInput = document.getElementById('accountHolderInput');
  const saveSettlementBtn = document.getElementById('saveSettlementBtn');
  const toast = document.getElementById('toast');

  if (backToMeetingLink) {
    backToMeetingLink.href = `/m/${MEETING_ID}` + (hostToken ? `?host=${encodeURIComponent(hostToken)}` : '') + '#timetable';
    backToMeetingLink.addEventListener('click', (e) => {
      if (hasUnsavedChanges) {
        if (!confirm('수정된 세부 정산 내역이 아직 저장되지 않았습니다.\n변경사항을 저장하지 않고 모임 화면으로 이동하시겠습니까?')) {
          e.preventDefault();
        }
      }
    });
  }

  // 표준 금융결제원 3자리 은행 코드 매핑 (토스 딥링크용)
  const BANK_CODES = {
    '카카오뱅크': '090',
    '토스뱅크': '092',
    'KB국민은행': '004',
    '국민은행': '004',
    '신한은행': '088',
    '우리은행': '020',
    '하나은행': '081',
    'NH농협': '011',
    '농협은행': '011',
    'IBK기업은행': '003',
    '기업은행': '003',
    '새마을금고': '045',
    '케이뱅크': '089',
    'SC제일은행': '023',
    '우체국': '071',
    '신협': '048',
    '부산은행': '032',
    '대구은행': '031',
    '경남은행': '039',
    '광주은행': '034',
    '전북은행': '037',
    '제주은행': '035',
    '수협은행': '007'
  };

  const BANK_OPTIONS = [
    '카카오뱅크', '토스뱅크', 'KB국민은행', '신한은행', '우리은행', '하나은행',
    'NH농협', 'IBK기업은행', '새마을금고', '케이뱅크', '우체국', '신협',
    'SC제일은행', '부산은행', '대구은행', '경남은행', '광주은행', '기타'
  ];

  let currentMeeting = null;
  let isActuallyHost = false;
  let activeRoleMode = (roleParam === 'guest') ? 'guest' : 'host';
  let isHost = false;
  let attendeesList = [];
  const candidateAttendeesSet = new Set();
  const isValidMember = (name) => {
    if (!name || typeof name !== 'string') return false;
    const clean = name.trim();
    if (!clean) return false;
    const mTitle = ((currentMeeting && (currentMeeting.meeting_name || currentMeeting.title)) || '').trim();
    if (mTitle && (clean === mTitle || (mTitle.length > 5 && clean.includes(mTitle)))) return false;
    if (clean.startsWith('🎉') && clean.includes('모임')) return false;
    if (['모임', '모임 정산', '전체', '참여자'].includes(clean)) return false;
    return true;
  };
  let rounds = [];
  let masterAccount = { bank_name: '', account_number: '', account_holder: '' };
  let memberStates = {};
  let selectedNickname = '';

  let hasUnsavedChanges = false;
  function markUnsavedChanges(val) {
    hasUnsavedChanges = Boolean(val);
    if (saveSettlementBtn) {
      if (hasUnsavedChanges) {
        saveSettlementBtn.innerHTML = '💾 정산 내역 저장하기 <span style="font-size: 0.76rem; background: #FEF08A; color: #854D0E; padding: 2px 7px; border-radius: 999px; margin-left: 6px; font-weight: 800;">변경사항 있음</span>';
        saveSettlementBtn.style.boxShadow = '0 0 0 2px #F59E0B, 0 4px 14px rgba(245, 158, 11, 0.35)';
      } else {
        saveSettlementBtn.innerHTML = '💾 정산 내역 저장하기';
        saveSettlementBtn.style.boxShadow = '0 4px 14px rgba(37, 99, 235, 0.22)';
      }
    }
  }

  // 변경사항 저장 여부 확인 (페이지 이탈 방지)
  window.addEventListener('beforeunload', (e) => {
    if (hasUnsavedChanges) {
      e.preventDefault();
      e.returnValue = '수정된 세부 정산 내역이 아직 저장되지 않았습니다. 저장하지 않고 나가시겠습니까?';
      return e.returnValue;
    }
  });

  function getMemberNickname() {
    // 0. 모임 주최자인 경우 (isHost 또는 주최자 모드일 때) 주최자 닉네임 최우선 매칭 (이채원)
    const hostNick = (currentMeeting?.host_nickname || currentMeeting?.host_name || '이채원').trim();
    if (isHost && activeRoleMode !== 'guest' && hostNick) {
      return hostNick;
    }

    // [중요] 참여자(게스트) 모드인 경우: 주최자(이채원)가 아닌 다른 참여자(예: '김민수')로 가정하여 설정
    if (activeRoleMode === 'guest' || roleParam === 'guest') {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const qNick = urlParams.get('nick') || urlParams.get('nickname') || urlParams.get('member');
        if (qNick && qNick.trim() && qNick.trim() !== hostNick) return qNick.trim();
      } catch (e) {}

      const allNames = (currentMeeting?.settlement?.participants || currentMeeting?.participants || []);
      const nonHostNames = allNames.filter(n => n && n.trim() !== hostNick);

      const storedGuest = localStorage.getItem(`guest_nickname_${MEETING_ID}`);
      if (storedGuest && storedGuest.trim() && storedGuest.trim() !== hostNick && nonHostNames.includes(storedGuest.trim())) {
        return storedGuest.trim();
      }

      if (nonHostNames.length > 0) {
        return nonHostNames[0].trim();
      }
      return '김민수';
    }

    // 0-1. URL 쿼리 파라미터 (?nick= 또는 ?nickname= 또는 ?member=)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const qNick = urlParams.get('nick') || urlParams.get('nickname') || urlParams.get('member');
      if (qNick && qNick.trim()) return qNick.trim();
    } catch (e) {}

    // 1. 서버 세션 사용자 정보 (settlement.html의 CURRENT_USER)
    if (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.nickname) {
      return String(CURRENT_USER.nickname).trim();
    }
    // 2. 투표/모임 참여 시 저장된 voter_name
    const voterNick = localStorage.getItem('voter_name');
    if (voterNick && voterNick.trim()) return voterNick.trim();

    // 3. 로컬스토리지 저장 닉네임 (guest_nickname_MEETING_ID 등)
    const stored = localStorage.getItem(`guest_nickname_${MEETING_ID}`) || localStorage.getItem('guest_nickname') || localStorage.getItem('allmeet_my_nickname') || myStoredNick;
    if (stored && stored.trim()) return stored.trim();

    // 4. 카카오 로그인 사용자 정보
    try {
      const kakaoUser = JSON.parse(localStorage.getItem('allmeet_kakao_user') || '{}');
      if (kakaoUser && kakaoUser.nickname) return String(kakaoUser.nickname).trim();
    } catch (e) {}
    // 5. 올밋 계정 정보
    try {
      const allmeetUser = JSON.parse(localStorage.getItem('allmeet_user') || '{}');
      if (allmeetUser && allmeetUser.nickname) return String(allmeetUser.nickname).trim();
    } catch (e) {}
    // 6. 기본 주최자 닉네임 fallback
    if (hostNick) {
      return hostNick;
    }
    return '';
  }

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  function getCleanAccount(accountNum) {
    return String(accountNum || '').replace(/[^0-9]/g, '');
  }

  async function copyCleanAccountNumber(accountNum, bankName, holderName) {
    const cleanNum = getCleanAccount(accountNum);
    if (!cleanNum) {
      showToast('복사할 계좌번호가 없습니다.');
      return;
    }
    const meta = [bankName, holderName].filter(Boolean).join(' ');
    try {
      await navigator.clipboard.writeText(cleanNum);
      showToast(`계좌번호(${cleanNum}) 복사 완료! 송금 후 아래 [송금 완료했어요] 버튼을 눌러주세요 💸`);
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = cleanNum;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(`계좌번호(${cleanNum}) 복사 완료! 송금 후 아래 [송금 완료했어요] 버튼을 눌러주세요 💸`);
    }
  }

  function getTossDeepLink(bankName, accountNum, amount) {
    const cleanNum = getCleanAccount(accountNum);
    const bankCode = BANK_CODES[bankName] || bankName || '';
    const sendAmount = parseInt(amount, 10) || 0;
    return `supertoss://send?bank=${encodeURIComponent(bankCode)}&account=${encodeURIComponent(cleanNum)}&amount=${sendAmount}`;
  }

  function handleTossLinkClick(e, bankName, accountNum, amount) {
    const cleanNum = getCleanAccount(accountNum);
    if (!cleanNum) {
      e.preventDefault();
      showToast('등록된 계좌번호가 없습니다.');
      return;
    }
    // 우선 클립보드에 계좌번호 복사 지원
    copyCleanAccountNumber(cleanNum, bankName, '');
    showToast(`토스 앱으로 연결합니다. (미설치 시 복사된 계좌 ${cleanNum} 로 송금해 주세요)`);
  }

  async function loadSettlementData() {
    loadingState.style.display = 'flex';
    errorState.style.display = 'none';

    try {
      const isGuestMode = (roleParam === 'guest');
      const url = `/api/meetings/${MEETING_ID}` + (hostToken ? `?token=${encodeURIComponent(hostToken)}` : '');
      const res = await fetch(url);
      if (!res.ok) throw new Error('Load failed');

      const data = await res.json();
      currentMeeting = data.meeting || {};

      if (currentMeeting.host_token && !hostToken) {
        hostToken = currentMeeting.host_token;
        localStorage.setItem(`host_token_${MEETING_ID}`, hostToken);
      }

      isActuallyHost = Boolean(currentMeeting.is_host || hostToken || (MEETING_ID === 'demo-settlement'));
      if (roleParam === 'guest') {
        activeRoleMode = 'guest';
      } else if (!isActuallyHost) {
        activeRoleMode = 'guest';
      } else {
        activeRoleMode = 'host';
      }
      isHost = (activeRoleMode === 'host' && isActuallyHost);

      updateRoleSwitcherUI();

      if (!isHost && hostDashboardCard) {
        hostDashboardCard.style.display = 'none';
      }

      meetingTitleText.textContent = `${currentMeeting.meeting_name || currentMeeting.title || '모임'} 회비 정산`;

      const serverParticipants = (currentMeeting.participants || []).filter(isValidMember);
      const loadedAttendees = new Set(serverParticipants);

      const settlement = currentMeeting.settlement || {};
      masterAccount = {
        bank_name: settlement.bank_name || '카카오뱅크',
        account_number: settlement.account_number || '',
        account_holder: settlement.account_holder || (currentMeeting.host_nickname || currentMeeting.host_name || '')
      };

      memberStates = settlement.member_states || {};

      if (settlement.rounds && settlement.rounds.length > 0) {
        rounds = settlement.rounds.map((r, i) => ({
          round_no: r.round_no || i + 1,
          round_title: r.round_title || `${i + 1}차`,
          expense: parseInt(r.expense, 10) || 0,
          bank_name: r.bank_name || masterAccount.bank_name,
          account_number: r.account_number || masterAccount.account_number,
          account_holder: r.account_holder || masterAccount.account_holder,
          is_custom_account: Boolean(r.bank_name && r.account_number && (r.account_number !== masterAccount.account_number)),
          item_default_assign: r.item_default_assign || 'all',
          attendees: Array.isArray(r.attendees) ? r.attendees.filter(isValidMember) : [],
          items: Array.isArray(r.items) ? r.items.map(it => ({
            item_name: it.item_name || '',
            item_price: parseInt(it.item_price, 10) || 0,
            item_quantity: parseInt(it.item_quantity, 10) || 1,
            assigned_members: Array.isArray(it.assigned_members) ? it.assigned_members.filter(isValidMember) : []
          })) : [],
          receipt_img_url: r.receipt_img_url || ''
        }));
        rounds.forEach(r => r.attendees.forEach(a => { if (isValidMember(a)) loadedAttendees.add(a); }));
      } else {
        const schedule = currentMeeting.confirmed_schedule || [];
        if (schedule.length > 0) {
          rounds = schedule.map((sch, i) => ({
            round_no: i + 1,
            round_title: `${sch.round_title || `${i + 1}차`} (${sch.place_name || sch.category || '장소'})`,
            expense: 0,
            bank_name: masterAccount.bank_name,
            account_number: masterAccount.account_number,
            account_holder: masterAccount.account_holder,
            is_custom_account: false,
            item_default_assign: 'all',
            attendees: [...serverParticipants],
            items: [],
            receipt_img_url: ''
          }));
        } else {
          rounds = [
            { round_no: 1, round_title: '1차 (식사)', expense: 0, bank_name: masterAccount.bank_name, account_number: masterAccount.account_number, account_holder: masterAccount.account_holder, is_custom_account: false, item_default_assign: 'all', attendees: [...serverParticipants], items: [], receipt_img_url: '' },
            { round_no: 2, round_title: '2차 (카페/술자리)', expense: 0, bank_name: masterAccount.bank_name, account_number: masterAccount.account_number, account_holder: masterAccount.account_holder, is_custom_account: false, item_default_assign: 'all', attendees: [...serverParticipants], items: [], receipt_img_url: '' }
          ];
        }
      }

      // 후보 참석자 풀 구성
      candidateAttendeesSet.clear();
      const hostNick = (currentMeeting.host_nickname || currentMeeting.host_name || '').trim();
      if (hostNick && isValidMember(hostNick)) candidateAttendeesSet.add(hostNick);
      serverParticipants.forEach(p => { if (isValidMember(p)) candidateAttendeesSet.add(p.trim()); });
      loadedAttendees.forEach(a => { if (isValidMember(a)) candidateAttendeesSet.add(a.trim()); });

      if (candidateAttendeesSet.size === 0) {
        if (hostNick) candidateAttendeesSet.add(hostNick);
        candidateAttendeesSet.add('참여자 1');
        candidateAttendeesSet.add('참여자 2');
      }

      if (loadedAttendees.size === 0) {
        candidateAttendeesSet.forEach(c => loadedAttendees.add(c));
      }
      attendeesList = Array.from(loadedAttendees);

      renderSettlementView(settlement);
      loadingState.style.display = 'none';
      mainContent.style.display = 'flex';
    } catch (err) {
      console.error(err);
      loadingState.style.display = 'none';
      errorState.style.display = 'block';
    }
  }

  function updateRoleSwitcherUI() {
    if (roleTabHostBtn && roleTabGuestBtn) {
      if (activeRoleMode === 'host') {
        roleTabHostBtn.classList.add('active');
        roleTabHostBtn.style.background = 'white';
        roleTabHostBtn.style.color = 'var(--primary)';
        roleTabHostBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';

        roleTabGuestBtn.classList.remove('active');
        roleTabGuestBtn.style.background = 'transparent';
        roleTabGuestBtn.style.color = 'var(--text-muted)';
        roleTabGuestBtn.style.boxShadow = 'none';
      } else {
        roleTabGuestBtn.classList.add('active');
        roleTabGuestBtn.style.background = 'white';
        roleTabGuestBtn.style.color = 'var(--primary)';
        roleTabGuestBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';

        roleTabHostBtn.classList.remove('active');
        roleTabHostBtn.style.background = 'transparent';
        roleTabHostBtn.style.color = 'var(--text-muted)';
        roleTabHostBtn.style.boxShadow = 'none';
      }
    }

    const compactHostBtn = document.getElementById('settlementCompactHostBtn');
    const compactGuestBtn = document.getElementById('settlementCompactGuestBtn');
    if (compactHostBtn && compactGuestBtn) {
      if (activeRoleMode === 'host') {
        compactHostBtn.style.background = '#4F46E5';
        compactHostBtn.style.color = '#FFFFFF';
        compactGuestBtn.style.background = 'transparent';
        compactGuestBtn.style.color = '#64748B';
      } else {
        compactGuestBtn.style.background = '#4F46E5';
        compactGuestBtn.style.color = '#FFFFFF';
        compactHostBtn.style.background = 'transparent';
        compactHostBtn.style.color = '#64748B';
      }
    }

    if (guestPreviewBanner) {
      guestPreviewBanner.style.display = (activeRoleMode === 'guest' && isActuallyHost) ? 'flex' : 'none';
    }

    // 모임 총액 및 단톡방 안내문 복사 카드는 주최자에게만 표시 (참여자에게는 숨김)
    const totalSummaryCard = document.getElementById('totalSummaryCard');
    if (totalSummaryCard) {
      totalSummaryCard.style.display = (activeRoleMode === 'host' && isActuallyHost) ? 'block' : 'none';
    }

    if (roleHeaderBadge) {
      if (activeRoleMode === 'host') {
        roleHeaderBadge.textContent = '주최자 정산 관리';
        roleHeaderBadge.style.background = '#EEF2FF';
        roleHeaderBadge.style.color = '#4338CA';
      } else {
        roleHeaderBadge.textContent = '참여자 정산 및 송금';
        roleHeaderBadge.style.background = '#F1F5F9';
        roleHeaderBadge.style.color = '#334155';
      }
    }

    if (backToMeetingLink) {
      backToMeetingLink.href = `/m/${MEETING_ID}` + ((activeRoleMode === 'host' && hostToken) ? `?host=${encodeURIComponent(hostToken)}` : (activeRoleMode === 'guest' ? '?role=guest' : '')) + '#timetable';
    }
  }

  function renderSettlementView(settlement) {
    if (!settlement && currentMeeting) {
      settlement = currentMeeting.settlement || {};
    }
    isHost = (activeRoleMode === 'host' && isActuallyHost);
    updateRoleSwitcherUI();

    let personalCosts = {};
    let personalRounds = {};

    try {
      // 1. 대표 계좌 요약 카드 렌더링
      renderMasterAccountCard();
    } catch (e) {
      console.warn('[renderSettlementView] renderMasterAccountCard error:', e);
    }

    try {
      // 2. 차수별 목록 렌더링 및 세부 항목/참석자/금액 상태 계산
      renderRoundsList();
    } catch (e) {
      console.warn('[renderSettlementView] renderRoundsList error:', e);
    }

    try {
      const summary = calculateAndRenderSummary();
      personalCosts = summary.personalCosts || {};
      personalRounds = summary.personalRounds || {};
    } catch (e) {
      console.warn('[renderSettlementView] calculateAndRenderSummary error:', e);
    }

    try {
      // 4. 참여자 선택 드롭다운 갱신
      updateNicknameSelector(personalCosts);
    } catch (e) {
      console.warn('[renderSettlementView] updateNicknameSelector error:', e);
    }

    try {
      // 5. 내 맞춤 정산 카드 렌더링
      renderMySettlementCard(personalCosts, personalRounds);
    } catch (e) {
      console.warn('[renderSettlementView] renderMySettlementCard error:', e);
    }

    try {
      // 6. 주최자 수납 관리 대시보드 렌더링
      renderHostDashboard(personalCosts, personalRounds);
    } catch (e) {
      console.warn('[renderSettlementView] renderHostDashboard error:', e);
    }

    // 7. 최근 수정일 뱃지
    if (settlementDateBadge && settlement && settlement.updated_at) {
      settlementDateBadge.textContent = `최근 수정: ${settlement.updated_at}`;
    }
  }

  function renderMasterAccountCard() {
    if (!accountSummaryCard) return;
    const hasAccount = Boolean(masterAccount.account_number && masterAccount.account_number.trim());
    if (hasAccount) {
      if (emptyAccountState) emptyAccountState.style.display = 'none';
      if (accountDisplayBox) accountDisplayBox.style.display = 'flex';
      if (displayBankName) displayBankName.textContent = `🏦 ${masterAccount.bank_name || '은행'}`;
      if (displayAccountHolder) displayAccountHolder.textContent = masterAccount.account_holder ? `(예금주: ${masterAccount.account_holder})` : '';
      if (displayAccountNumber) displayAccountNumber.textContent = masterAccount.account_number;
      if (copyMasterAccountCleanBtn) copyMasterAccountCleanBtn.style.display = 'inline-flex';
      if (editMasterAccountBtn) editMasterAccountBtn.style.display = isHost ? 'inline-flex' : 'none';
      if (!isHost && masterAccountEditForm) masterAccountEditForm.style.display = 'none';
      if (openAddAccountBtn) openAddAccountBtn.style.display = 'none';

      if (quickTossLink) {
        quickTossLink.href = getTossDeepLink(masterAccount.bank_name, masterAccount.account_number, 0);
        quickTossLink.onclick = (e) => handleTossLinkClick(e, masterAccount.bank_name, masterAccount.account_number, 0);
      }
    } else {
      if (emptyAccountState) emptyAccountState.style.display = 'block';
      if (accountDisplayBox) accountDisplayBox.style.display = 'none';
      if (copyMasterAccountCleanBtn) copyMasterAccountCleanBtn.style.display = 'none';
      if (editMasterAccountBtn) editMasterAccountBtn.style.display = 'none';
      if (openAddAccountBtn) openAddAccountBtn.style.display = isHost ? 'inline-block' : 'none';
    }
  }

  function updateNicknameSelector(personalCosts) {
    const names = Object.keys(personalCosts);
    if (names.length === 0) {
      mySettlementCard.style.display = 'none';
      return;
    }
    mySettlementCard.style.display = 'block';

    selectMyNickname.innerHTML = '';
    const myNick = getMemberNickname();

    // 회원 닉네임 우선 자동 선택 로직
    let bestMatch = '';

    // 0. 주최자 뷰에서는 주최자 닉네임('이채원') 최우선 자동 선택
    const hostNick = (currentMeeting?.host_nickname || currentMeeting?.host_name || '이채원').trim();
    if (isHost && activeRoleMode !== 'guest' && hostNick && names.includes(hostNick)) {
      bestMatch = hostNick;
    }

    // 0-1. [중요] 참여자 뷰에서는 주최자('이채원')가 아닌 다른 일반 참여자('김민수' 등)로 자동 설정
    if (activeRoleMode === 'guest' || roleParam === 'guest') {
      const nonHostNames = names.filter(n => n.trim() !== hostNick);
      if (selectedNickname && selectedNickname !== hostNick && nonHostNames.includes(selectedNickname)) {
        bestMatch = selectedNickname;
      } else if (myNick && myNick !== hostNick && nonHostNames.includes(myNick)) {
        bestMatch = myNick;
      } else if (nonHostNames.length > 0) {
        bestMatch = nonHostNames[0]; // '김민수' 등 첫 번째 일반 참여자
      }
    }

    // 1. 이미 선택된 selectedNickname이 목록에 있으면 유지 (주최자 모드가 아닐 때)
    if (!bestMatch && selectedNickname && names.includes(selectedNickname)) {
      if (activeRoleMode !== 'guest' || selectedNickname !== hostNick) {
        bestMatch = selectedNickname;
      }
    }

    // 2. 사용자의 본인 닉네임(myNick)과 매칭 (정확한 일치 -> 부분 일치)
    if (!bestMatch && myNick) {
      if (activeRoleMode !== 'guest' || myNick !== hostNick) {
        const exact = names.find(n => n.trim() === myNick);
        if (exact) {
          bestMatch = exact;
        } else {
          const cleanMy = myNick.replace(/\s+/g, '').toLowerCase();
          const matched = names.find(n => {
            const cleanN = n.replace(/\s+/g, '').toLowerCase();
            return cleanN === cleanMy || cleanN.includes(cleanMy) || cleanMy.includes(cleanN);
          });
          if (matched) bestMatch = matched;
        }
      }
    }

    // 3. 로컬스토리지에 저장된 myStoredNick과 매칭
    if (!bestMatch && myStoredNick && names.includes(myStoredNick)) {
      if (activeRoleMode !== 'guest' || myStoredNick !== hostNick) {
        bestMatch = myStoredNick;
      }
    }

    // 4. 그래도 매칭되지 않는 경우:
    // 참여자 뷰에서는 주최자 외 일반 참여자 우선, 없으면 첫 번째
    if (!bestMatch) {
      if (roleParam === 'guest' || !isHost || activeRoleMode === 'guest') {
        const nonHostNames = names.filter(n => n !== hostNick);
        bestMatch = nonHostNames.length > 0 ? nonHostNames[0] : names[0];
      } else {
        bestMatch = names[0];
      }
    }

    selectedNickname = bestMatch;

    names.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      if (name === selectedNickname) {
        opt.selected = true;
      }
      selectMyNickname.appendChild(opt);
    });

    selectMyNickname.value = selectedNickname;

    // [본인 닉네임 고정 배지 표시: 참여자 확인 드롭다운을 제거하고 본인 닉네임만 표시]
    if (selectMyNicknameLabel) selectMyNicknameLabel.style.display = 'none';
    if (selectMyNickname) selectMyNickname.style.display = 'none';
    if (myFixedNicknameBadge) {
      myFixedNicknameBadge.style.display = 'inline-flex';
      myFixedNicknameBadge.innerHTML = `👤 <span>${escapeHtml(selectedNickname || bestMatch)} (나)</span>`;
    }
  }

  function renderMySettlementCard(personalCosts, personalRounds) {
    if (!selectedNickname || personalCosts[selectedNickname] === undefined) {
      mySettlementCard.style.display = 'none';
      return;
    }
    mySettlementCard.style.display = 'block';

    if (mySettlementCardTitle) {
      mySettlementCardTitle.textContent = `'${selectedNickname}' 님의 정산 내역 및 송금`;
    }

    myNicknameDisplay.textContent = selectedNickname;
    const myTotalAmount = personalCosts[selectedNickname] || 0;
    myAmountText.textContent = myTotalAmount.toLocaleString();

    const roundsNames = personalRounds[selectedNickname] || [];
    if (myRoundsDisplay) {
      myRoundsDisplay.textContent = roundsNames.length > 0 ? `참여: ${roundsNames.join(', ')}` : '참여 차수 없음';
    }

    // [각 사람별 맞춤 차수별 분담 금액]
    if (myBreakdownWrap) {
      myBreakdownWrap.innerHTML = '';
      const breakdownItems = [];

      rounds.forEach((r, idx) => {
        const isAttending = Array.isArray(r.attendees) && r.attendees.includes(selectedNickname);
        if (!isAttending) {
          // 참여하지 않은 차수는 표시하지 않음
          return;
        }

        let roundCost = 0;

        if (r.items && r.items.length > 0) {
          let itemsSum = 0;
          r.items.forEach(it => {
            const lineSum = (it.item_price || 0) * (it.item_quantity || 1);
            itemsSum += lineSum;
            const isDiscount = lineSum < 0 || (it.item_price || 0) < 0 || (it.item_name && (it.item_name.includes('할인') || it.item_name.includes('쿠폰')));
            const assigned = isDiscount
              ? r.attendees
              : (Array.isArray(it.assigned_members) && it.assigned_members.length > 0 ? it.assigned_members : r.attendees);

            if (assigned.includes(selectedNickname)) {
              const perItem = Math.floor(lineSum / assigned.length);
              roundCost += perItem;
            }
          });

          if (r.expense > itemsSum && r.attendees.includes(selectedNickname)) {
            const perRemainder = Math.floor((r.expense - itemsSum) / r.attendees.length);
            roundCost += perRemainder;
          }
        } else {
          const count = r.attendees.length || 1;
          roundCost = Math.floor((r.expense || 0) / count);
        }

        // 분담금이 0원인 차수는 표시하지 않음
        if (roundCost <= 0) {
          return;
        }

        breakdownItems.push(`
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; border-bottom: 1px dotted #FDE68A; font-size: 0.78rem;">
            <span style="font-weight: 700; color: #1E293B;">${escapeHtml(r.round_title || `${idx + 1}차`)}</span>
            <span style="color: #B45309; font-weight: 800;">${roundCost.toLocaleString()}원</span>
          </div>
        `);
      });

      if (breakdownItems.length > 0) {
        myBreakdownWrap.innerHTML = `
          <div style="font-size: 0.74rem; font-weight: 800; color: #78350F; margin-bottom: 4px; display: flex; align-items: center; justify-content: space-between;">
            <span>📋 차수별 분담 금액</span>
            <span style="color: #92400E; font-weight: 600; font-size: 0.72rem;">(참여: ${roundsNames.length}개 차수)</span>
          </div>
          ${breakdownItems.join('')}
        `;
        myBreakdownWrap.style.display = 'block';
      } else {
        myBreakdownWrap.style.display = 'none';
      }
    }

    // 내가 입금해야 할 계좌 목록 수집 (차수별 다른 계좌 대응)
    myAccountsContainer.innerHTML = '';

    // 참석한 차수들 중 계좌 정보 추출
    const myRounds = rounds.filter(r => r.attendees.includes(selectedNickname) && r.expense > 0);
    const accountMap = new Map();

    if (myRounds.length === 0) {
      // 차수가 없거나 금액이 0인 경우 대표 계좌 1개 출력
      const key = `${masterAccount.bank_name}_${masterAccount.account_number}_${masterAccount.account_holder}`;
      accountMap.set(key, {
        bank_name: masterAccount.bank_name,
        account_number: masterAccount.account_number,
        account_holder: masterAccount.account_holder,
        amount: myTotalAmount,
        roundsTitle: '전체 정산'
      });
    } else {
      myRounds.forEach(r => {
        let perCost = 0;
        if (r.items && r.items.length > 0) {
          let itemsSum = 0;
          r.items.forEach(it => {
            const lineSum = (it.item_price || 0) * (it.item_quantity || 1);
            itemsSum += lineSum;
            const isItemDiscount = lineSum < 0 || (it.item_price || 0) < 0 || (it.item_name && (it.item_name.includes('할인') || it.item_name.includes('쿠폰')));
            const assigned = isItemDiscount
              ? r.attendees
              : (Array.isArray(it.assigned_members) && it.assigned_members.length > 0 ? it.assigned_members : r.attendees);
            if (assigned.length > 0 && assigned.includes(selectedNickname)) {
              perCost += Math.floor(lineSum / assigned.length);
            }
          });
          if (r.expense > itemsSum && r.attendees.includes(selectedNickname)) {
            perCost += Math.floor((r.expense - itemsSum) / r.attendees.length);
          }
        } else {
          const count = r.attendees.length || 1;
          perCost = Math.floor(r.expense / count);
        }

        if (perCost <= 0) return;

        const bName = r.bank_name || masterAccount.bank_name;
        const aNum = r.account_number || masterAccount.account_number;
        const aHolder = r.account_holder || masterAccount.account_holder;
        const key = `${bName}_${aNum}_${aHolder}`;

        if (accountMap.has(key)) {
          const item = accountMap.get(key);
          item.amount += perCost;
          item.roundsTitle += `, ${r.round_title}`;
        } else {
          accountMap.set(key, {
            bank_name: bName,
            account_number: aNum,
            account_holder: aHolder,
            amount: perCost,
            roundsTitle: r.round_title
          });
        }
      });
    }

    accountMap.forEach(item => {
      const cleanNum = getCleanAccount(item.account_number);
      const card = document.createElement('div');
      card.className = 'account-box';
      card.style.borderColor = '#FCD34D';

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: baseline;">
          <div>
            <span style="font-size: 0.78rem; font-weight: 700; color: #4338CA;">[${escapeHtml(item.roundsTitle)}]</span>
            <span style="font-weight: 800; color: #1E293B; margin-left: 4px; font-size: 0.82rem;">${escapeHtml(item.bank_name || '은행')}</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 800; color: #B45309;">${item.amount.toLocaleString()}원</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 2px 0;">
          <span class="clean-account-num" style="font-size: 1.05rem;">${escapeHtml(item.account_number || '계좌번호 미등록')}</span>
          <span style="font-size: 0.76rem; color: #64748B; font-weight: 600;">(예금주: ${escapeHtml(item.account_holder || '미지정')})</span>
        </div>
        <div style="display: flex; gap: 5px; margin-top: 4px;">
          <button type="button" class="btn btn-outline btn-sm copy-my-account-btn" style="flex: 1; font-weight: 700; font-size: 0.75rem; background: white; padding: 4px 6px;">
            📋 계좌번호 숫자만 복사
          </button>
          <a href="${getTossDeepLink(item.bank_name, item.account_number, item.amount)}" target="_blank" class="btn-toss my-toss-link" style="flex: 1; font-size: 0.75rem; padding: 4px 6px;">
            토스로 빠른 송금
          </a>
        </div>
      `;

      const copyBtn = card.querySelector('.copy-my-account-btn');
      copyBtn.addEventListener('click', () => {
        copyCleanAccountNumber(item.account_number, item.bank_name, item.account_holder);
      });

      const tossBtn = card.querySelector('.my-toss-link');
      tossBtn.addEventListener('click', (e) => {
        handleTossLinkClick(e, item.bank_name, item.account_number, item.amount);
      });

      myAccountsContainer.appendChild(card);
    });

    // 수납 상태 머신 UI
    const state = memberStates[selectedNickname] || { transfer_status: 'PENDING' };
    const curStatus = (state.transfer_status || 'PENDING').toUpperCase();

    // 현재 선택된 참여자 닉네임 로컬스토리지에 저장 (새로고침/재방문 시에도 유지)
    try {
      localStorage.setItem(`guest_nickname_${MEETING_ID}`, selectedNickname);
    } catch (e) {}

    const sentAt = state.sent_at;
    const confirmedAt = state.confirmed_at;

    if (curStatus === 'CONFIRMED') {
      myStatusBadge.className = 'status-badge status-confirmed';
      myStatusBadge.innerHTML = '✅ 입금 확인 완료';
      mySentToggleBtn.style.display = 'none';
      myStatusNoticeText.textContent = '주최자 확인 완료';
      myStatusNoticeText.style.color = '#059669';
    } else if (curStatus === 'SENT') {
      myStatusBadge.className = 'status-badge status-sent';
      myStatusBadge.innerHTML = '📨 송금 완료 알림됨';
      myStatusNoticeText.textContent = sentAt ? `보냄 (${sentAt.slice(11, 16)}) · 확인 대기 중` : '주최자 입금 확인 대기 중';
      myStatusNoticeText.style.color = '#4F46E5';

      mySentToggleBtn.style.display = 'block';
      mySentToggleBtn.innerHTML = `↩️ 송금 완료 알림 취소`;
      mySentToggleBtn.style.background = '#64748B';
      mySentToggleBtn.style.color = '#FFFFFF';
      mySentToggleBtn.style.boxShadow = 'none';
      mySentToggleBtn.title = '송금 알림을 취소하고 대기 상태로 되돌립니다.';
    } else {
      myStatusBadge.className = 'status-badge status-pending';
      myStatusBadge.innerHTML = '⏳ 송금 대기 (미송금)';
      myStatusNoticeText.textContent = '송금 후 아래 버튼을 눌러주세요';
      myStatusNoticeText.style.color = '#B45309';

      mySentToggleBtn.style.display = 'block';
      mySentToggleBtn.innerHTML = `💸 송금 완료했어요 ✔`;
      mySentToggleBtn.style.background = '#4F46E5';
      mySentToggleBtn.style.color = '#FFFFFF';
      mySentToggleBtn.style.boxShadow = '0 2px 6px rgba(79, 70, 229, 0.3)';
      mySentToggleBtn.title = '계좌로 입금 후 이 버튼을 누르면 주최자에게 송금 완료 알림이 전송됩니다.';
    }
  }

  function renderHostDashboard(personalCosts, personalRounds) {
    if (!hostDashboardCard) return;
    // 참여자/게스트 뷰에서는 주최자 전용 수납 관리 대시보드 완전 숨김
    if (!isHost || activeRoleMode === 'guest') {
      hostDashboardCard.style.display = 'none';
      return;
    }

    const names = Object.keys(personalCosts);
    if (names.length === 0) {
      hostDashboardCard.style.display = 'none';
      return;
    }

    hostDashboardCard.style.display = 'block';

    let confirmedCount = 0;
    let sentCount = 0;
    let pendingCount = 0;

    names.forEach(name => {
      const st = (memberStates[name]?.transfer_status || 'PENDING').toUpperCase();
      if (st === 'CONFIRMED') confirmedCount++;
      else if (st === 'SENT') sentCount++;
      else pendingCount++;
    });

    const totalCount = names.length;
    const ratio = totalCount > 0 ? Math.round((confirmedCount / totalCount) * 100) : 0;

    confirmedRatioText.textContent = `${confirmedCount} / ${totalCount}명 완료 (${ratio}%)`;
    paymentProgressBar.style.width = `${ratio}%`;

    // 상단 카운트 뱃지 및 알림 배너 업데이트
    const dashSentBadge = document.getElementById('dashSentCountBadge');
    const dashPendingBadge = document.getElementById('dashPendingCountBadge');
    const dashConfirmedBadge = document.getElementById('dashConfirmedCountBadge');
    const dashAlertBanner = document.getElementById('dashSentAlertBanner');
    const dashAlertText = document.getElementById('dashSentAlertText');

    if (dashSentBadge) dashSentBadge.textContent = `📨 송금 완료 (확인 필요): ${sentCount}명`;
    if (dashPendingBadge) dashPendingBadge.textContent = `⏳ 미송금: ${pendingCount}명`;
    if (dashConfirmedBadge) dashConfirmedBadge.textContent = `✅ 확인 완료: ${confirmedCount}명`;

    if (dashAlertBanner) {
      if (sentCount > 0) {
        dashAlertBanner.style.display = 'flex';
        if (dashAlertText) dashAlertText.textContent = `${sentCount}명이 송금을 완료했다고 알렸습니다! 계좌 입금 확인 후 아래 [입금 확인 완료]를 눌러주세요.`;
      } else {
        dashAlertBanner.style.display = 'none';
      }
    }

    // [중요] 정렬: 송금 완료 알림(SENT, 확인 필요) 최우선 -> 미송금(PENDING) -> 확인 완료(CONFIRMED)
    const sortedNames = [...names].sort((a, b) => {
      const stA = (memberStates[a]?.transfer_status || 'PENDING').toUpperCase();
      const stB = (memberStates[b]?.transfer_status || 'PENDING').toUpperCase();
      const order = { 'SENT': 1, 'PENDING': 2, 'CONFIRMED': 3 };
      return (order[stA] || 2) - (order[stB] || 2);
    });

    memberStatusList.innerHTML = '';
    sortedNames.forEach(name => {
      const cost = personalCosts[name] || 0;
      const mState = memberStates[name] || {};
      const st = (mState.transfer_status || 'PENDING').toUpperCase();
      const rList = personalRounds[name] || [];
      const sentTime = mState.sent_at ? mState.sent_at.slice(11, 16) : '';
      const confirmedTime = mState.confirmed_at ? mState.confirmed_at.slice(11, 16) : '';

      const row = document.createElement('div');
      row.style.borderRadius = '8px';
      row.style.padding = '10px 12px';
      row.style.display = 'flex';
      row.style.justifyContent = 'space-between';
      row.style.alignItems = 'center';
      row.style.gap = '8px';
      row.style.transition = 'all 0.2s';

      let badgeHtml = '';
      let actionBtnHtml = '';

      if (st === 'SENT') {
        // [송금 완료 알림됨] - 참여자가 보냈다고 누른 상태!
        row.style.background = '#EEF2FF';
        row.style.border = '1.5px solid #6366F1';
        row.style.boxShadow = '0 2px 8px rgba(99, 102, 241, 0.2)';

        badgeHtml = `
          <span class="status-badge status-sent" style="background: #4F46E5; color: white; font-weight: 800; padding: 3px 8px;">
            📨 송금 완료 알림됨! ${sentTime ? `(${sentTime})` : ''}
          </span>
        `;
        actionBtnHtml = `
          <button type="button" class="btn btn-primary btn-sm toggle-status-btn" data-name="${escapeHtml(name)}" data-target="CONFIRMED" style="font-size: 0.82rem; padding: 6px 12px; font-weight: 800; background: #059669; border-color: #059669; box-shadow: 0 1px 3px rgba(5, 150, 105, 0.3); white-space: nowrap;">
            입금 확인 완료 ✅
          </button>
        `;
      } else if (st === 'CONFIRMED') {
        // [입금 확인 완료] - 주최자가 확인 마침
        row.style.background = '#F0FDF4';
        row.style.border = '1px solid #A7F3D0';

        badgeHtml = `
          <span class="status-badge status-confirmed" style="background: #D1FAE5; color: #047857; font-weight: 700; padding: 3px 8px;">
            ✅ 입금 확인 완료 ${confirmedTime ? `(${confirmedTime})` : ''}
          </span>
        `;
        actionBtnHtml = `
          <button type="button" class="btn btn-outline btn-sm toggle-status-btn" data-name="${escapeHtml(name)}" data-target="PENDING" style="font-size: 0.72rem; padding: 3px 7px; color: #64748B; border-color: #CBD5E1; white-space: nowrap;" title="확인 완료를 취소하고 대기 상태로 되돌립니다">
            확인 취소 ↩
          </button>
        `;
      } else {
        // [미송금] - 아직 참여자가 송금 안 함
        row.style.background = 'white';
        row.style.border = '1px solid #E2E8F0';

        badgeHtml = `
          <span class="status-badge status-pending" style="background: #FEF3C7; color: #92400E; font-weight: 700; padding: 3px 8px;">
            ⏳ 아직 안 보냄 (미송금)
          </span>
        `;
        actionBtnHtml = `
          <button type="button" class="btn btn-outline btn-sm toggle-status-btn" data-name="${escapeHtml(name)}" data-target="CONFIRMED" style="font-size: 0.74rem; padding: 4px 9px; color: #059669; border-color: #6EE7B7; background: #ECFDF5; white-space: nowrap;" title="참여자가 버튼을 누르지 않았더라도 주최자가 통장 확인 후 완료 처리">
            확인 완료
          </button>
        `;
      }

      row.innerHTML = `
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <strong style="color: #1E293B; font-size: 0.92rem; display: inline-flex; align-items: center; gap: 4px;">👤 ${escapeHtml(name)}</strong>
            ${badgeHtml}
          </div>
          <div style="font-size: 0.76rem; color: #64748B; margin-top: 3px; display: flex; align-items: baseline; gap: 4px; flex-wrap: wrap;">
            <span>${escapeHtml(rList.join(', '))}</span>
            <span>➔</span>
            <strong style="color: var(--primary); font-size: 0.84rem;">${cost.toLocaleString()}원</strong>
          </div>
          ${st === 'SENT' ? `
          <div style="font-size: 0.72rem; color: #4338CA; font-weight: 700; margin-top: 3px;">
            💡 참여자가 송금을 완료했다고 알렸습니다. 통장 입금 확인 후 우측 [입금 확인 완료]를 눌러주세요.
          </div>
          ` : ''}
        </div>
        <div style="flex-shrink: 0; margin-left: 8px;">
          ${actionBtnHtml}
        </div>
      `;

      const btn = row.querySelector('.toggle-status-btn');
      if (btn) {
        btn.addEventListener('click', async () => {
          const targetStatus = btn.getAttribute('data-target');
          await updateMemberStatus(name, targetStatus);
        });
      }

      memberStatusList.appendChild(row);
    });
  }

  async function updateMemberStatus(nickname, newStatus) {
    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/settlement/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: nickname,
          status: newStatus
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        memberStates = data.member_states || memberStates;
        showToast(`'${nickname}' 님의 송금 상태가 변경되었습니다.`);
        const { personalCosts, personalRounds } = calculateAndRenderSummary();
        renderMySettlementCard(personalCosts, personalRounds);
        renderHostDashboard(personalCosts, personalRounds);
      } else {
        showToast(data.message || '상태 변경에 실패했습니다.');
      }
    } catch (err) {
      showToast('오류가 발생했습니다. 다시 시도해 주세요.');
    }
  }

  function openReceiptModal(imgUrl) {
    let modal = document.getElementById('receiptModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'receiptModal';
      modal.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px;';
      modal.innerHTML = `
        <div style="position: relative; max-width: 95vw; max-height: 90vh; display: flex; flex-direction: column; align-items: center;">
          <button id="closeReceiptModalBtn" style="position: absolute; top: -38px; right: 0; background: none; border: none; color: white; font-size: 1.8rem; cursor: pointer;">✕</button>
          <img id="receiptModalImg" src="" style="max-width: 100%; max-height: 82vh; border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,0.5);">
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('#closeReceiptModalBtn').onclick = () => { modal.style.display = 'none'; };
      modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }
    modal.querySelector('#receiptModalImg').src = imgUrl;
    modal.style.display = 'flex';
  }

  function promptDeleteReceipt(round) {
    if (!round.items || round.items.length === 0) {
      if (confirm('첨부된 영수증 사진을 삭제하시겠습니까?')) {
        round.receipt_img_url = '';
        renderRoundsList();
        markUnsavedChanges(true);
        showToast('영수증 사진이 삭제되었습니다.');
      }
      return;
    }

    let modal = document.getElementById('deleteReceiptModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'deleteReceiptModal';
      modal.className = 'modal-overlay';
      modal.style.cssText = 'position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); z-index: 10050; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; backdrop-filter: blur(4px);';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="modal-content" style="max-width: 380px; padding: 22px 20px; border-radius: 14px; text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2); background: white;">
        <div style="font-size: 2.2rem; margin-bottom: 8px;">🧾</div>
        <h4 style="font-size: 1.05rem; font-weight: 800; color: #1E293B; margin-bottom: 8px;">영수증 및 세부 항목 삭제</h4>
        <p style="font-size: 0.86rem; color: #475569; line-height: 1.5; margin-bottom: 20px; word-break: keep-all;">
          영수증을 삭제하면 스캔으로 추가된<br><strong>세부 항목들도 모두 삭제</strong>하시겠습니까?
        </p>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <button type="button" id="delAllReceiptAndItemsBtn" class="btn" style="background: #EF4444; color: white; border: none; border-radius: 8px; padding: 10px; font-size: 0.88rem; font-weight: 700; cursor: pointer;">
            🗑️ 세부 항목도 함께 모두 삭제
          </button>
          <button type="button" id="delOnlyReceiptPhotoBtn" class="btn btn-outline" style="background: #F8FAFC; color: #334155; border: 1px solid #CBD5E1; border-radius: 8px; padding: 9px; font-size: 0.84rem; font-weight: 700; cursor: pointer;">
            📷 영수증 사진만 삭제 (항목 유지)
          </button>
          <button type="button" id="cancelDelReceiptBtn" style="background: transparent; border: none; color: #64748B; font-size: 0.82rem; padding: 6px; cursor: pointer; margin-top: 2px;">
            취소
          </button>
        </div>
      </div>
    `;

    modal.style.display = 'flex';

    modal.querySelector('#delAllReceiptAndItemsBtn').onclick = () => {
      round.receipt_img_url = '';
      round.items = [];
      round.expense = 0;
      modal.style.display = 'none';
      renderRoundsList();
      recalcSettlementSummary();
      markUnsavedChanges(true);
      showToast('영수증과 세부 항목이 모두 삭제되었습니다.');
    };

    modal.querySelector('#delOnlyReceiptPhotoBtn').onclick = () => {
      round.receipt_img_url = '';
      modal.style.display = 'none';
      renderRoundsList();
      markUnsavedChanges(true);
      showToast('영수증 사진만 삭제되었습니다.');
    };

    modal.querySelector('#cancelDelReceiptBtn').onclick = () => {
      modal.style.display = 'none';
    };

    modal.onclick = (e) => {
      if (e.target === modal) modal.style.display = 'none';
    };
  }

  function syncRoundExpenseFromItems(round) {
    if (Array.isArray(round.items) && round.items.length > 0) {
      const sum = round.items.reduce((acc, it) => {
        const p = parseInt(it.item_price, 10) || 0;
        const q = parseInt(it.item_quantity, 10) || 1;
        return acc + (p * q);
      }, 0);
      round.expense = sum;
    }
  }

  function renderRoundsList() {
    const isHostMode = isHost;
    if (addRoundBtn) addRoundBtn.style.display = isHostMode ? 'inline-flex' : 'none';
    const saveSettlementBtnWrap = document.getElementById('saveSettlementBtnWrap');
    if (saveSettlementBtnWrap) saveSettlementBtnWrap.style.display = isHostMode ? 'block' : 'none';
    if (saveSettlementBtn) saveSettlementBtn.style.display = isHostMode ? 'block' : 'none';
    roundsListContainer.innerHTML = '';

    rounds.forEach((round, rIndex) => {
      const card = document.createElement('div');
      card.className = 'round-card';
      if (!Array.isArray(round.attendees)) round.attendees = [];
      if (!Array.isArray(round.items)) round.items = [];

      let itemsTotal = 0;
      if (round.items.length > 0) {
        round.items.forEach(it => {
          itemsTotal += (parseInt(it.item_price, 10) || 0) * (parseInt(it.item_quantity, 10) || 1);
        });
        // 세부 항목이 존재할 경우 항목 총합이 지출 금액으로 자동 연동됨
        if (itemsTotal !== 0) {
          round.expense = itemsTotal;
        }
      }

      const count = round.attendees.length;
      const isCustomAcc = Boolean(round.is_custom_account);

      // 참석자 목록은 기본적으로 접혀있는 상태로 시작
      if (round._attendeesCollapsed === undefined) {
        round._attendeesCollapsed = true;
      }

      card.innerHTML = `
        <!-- 영수증 상단 헤더 장식 -->
        <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 8px; margin-bottom: 10px; border-bottom: 1.5px dashed #94A3B8;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 0.72rem; font-weight: 800; color: #4F46E5; background: #EEF2FF; border: 1px solid #C7D2FE; padding: 2px 7px; border-radius: 4px; font-family: monospace; letter-spacing: 0.5px;">RECEIPT</span>
            <span class="badge-round" style="font-size: 0.78rem; font-weight: 800; padding: 2px 8px; border-radius: 4px; background: #312E81; color: #FFFFFF;">${rIndex + 1}차</span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 0.7rem; color: #64748B; font-family: monospace; font-weight: 700;">NO. ${String(rIndex + 1).padStart(3, '0')}</span>
            ${isHostMode ? `
              <button type="button" class="btn btn-outline btn-sm delete-round-btn" data-index="${rIndex}" style="color: #EF4444; border-color: #FECACA; background: transparent; font-size: 0.72rem; font-weight: 600; padding: 2px 7px; border-radius: 4px;">
                삭제
              </button>
            ` : ''}
          </div>
        </div>

        <!-- 영수증 상호명 / 차수명 -->
        <div style="margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
          ${isHostMode ? `
            <div style="flex: 1; display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.8rem; font-weight: 700; color: #475569; white-space: nowrap;">장소/상호:</span>
              <input type="text" class="round-title-input input-text" value="${escapeHtml(round.round_title)}" placeholder="예: 1차 카츠왕 시청역점" style="flex: 1; padding: 5px 10px; font-size: 0.92rem; font-weight: 800; border-radius: 8px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #0F172A;">
            </div>
          ` : `
            <div style="font-size: 1.05rem; font-weight: 900; color: #0F172A; display: flex; align-items: center; gap: 6px;">
              <span>🧾</span>
              <span>${escapeHtml(round.round_title)}</span>
            </div>
          `}
        </div>

        <!-- [영수증 세부 품목 & 스캔 내역] -->
        <div style="background: #F8FAFF; border: 1px solid #C7D2FE; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 1px 3px rgba(99, 102, 241, 0.04);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.86rem; font-weight: 800; color: #312E81;">📑 영수증 세부 내역</span>
              <span class="badge-items-count" style="font-size: 0.72rem; padding: 2px 7px; border-radius: 4px; background: #EEF2FF; color: #3730A3; font-weight: 800; border: 1px solid #C7D2FE;">${round.items.length}개 항목</span>
            </div>
            ${isHostMode ? `
            <div style="display: flex; align-items: center; gap: 6px;">
              <input type="file" accept="image/*" class="round-receipt-file-input" style="display: none;">
              <button type="button" class="btn btn-sm round-scan-receipt-btn" style="font-size: 0.76rem; padding: 5px 11px; font-weight: 800; color: #FFFFFF; background: #4F46E5; border: none; border-radius: 7px; box-shadow: 0 1px 3px rgba(79, 70, 229, 0.25); display: inline-flex; align-items: center; gap: 4px;" title="영수증 사진 촬영 또는 기기에서 영수증 사진 업로드">
                🧾 영수증 업로드
              </button>
            </div>
            ` : ''}
          </div>

          ${isHostMode ? `
          <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 6px 10px; margin-bottom: 8px; font-size: 0.72rem; color: #475569; font-weight: 600; display: flex; align-items: center; gap: 5px;">
            <span style="font-size: 0.80rem; flex-shrink: 0;">💡</span>
            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">항목이나 금액을 터치해 수정하고, 함께 먹은 사람을 체크해 1/N 분할하세요.</span>
          </div>
          ` : ''}

          <div class="round-ocr-loading" style="display: none; align-items: center; gap: 6px; font-size: 0.76rem; color: #6366F1; padding: 6px 0;">
            <div class="spinner" style="width: 14px; height: 14px; border-width: 2px;"></div>
            <span>영수증 사진에서 세부 항목과 금액을 자동 분석하고 있습니다...</span>
          </div>

          <!-- 영수증 사진 미리보기 -->
          ${round.receipt_img_url ? `
            <div style="display: flex; align-items: center; gap: 6px; margin: 4px 0 6px; padding: 4px 8px; background: #FFFFFF; border: 1px solid #C7D2FE; border-radius: 6px;">
              <img src="${round.receipt_img_url}" alt="스캔된 영수증" class="round-receipt-preview-img" style="width: 32px; height: 32px; object-fit: cover; border-radius: 4px; cursor: pointer; border: 1px solid #CBD5E1;" title="클릭 시 크게보기">
              <div style="flex: 1; font-size: 0.72rem; color: #334155; display: flex; align-items: center; gap: 6px;">
                <span style="font-weight: 800;">🧾 첨부된 원본 영수증</span>
                <button type="button" class="btn-link round-view-receipt-btn" style="font-size: 0.70rem; color: #4338CA; text-decoration: underline; background: none; border: none; padding: 0; cursor: pointer; font-weight: 700;">🔍 원본 사진 크게보기</button>
              </div>
              ${isHostMode ? `
                <button type="button" class="btn btn-outline btn-sm round-delete-receipt-btn" style="font-size: 0.68rem; padding: 2px 6px; color: #EF4444; border-color: #FECACA; border-radius: 4px; font-weight: 700;">삭제</button>
              ` : ''}
            </div>
          ` : ''}

          <!-- 세부 항목 목록 컨테이너 -->
          <div class="round-items-container" style="display: ${round.items.length > 0 ? 'flex' : 'none'}; flex-direction: column; gap: 5px; margin-top: 4px;">
            ${isHostMode ? `
            <!-- 일괄 선택 토글 버튼 바 -->
            <div style="display: flex; justify-content: flex-end; align-items: center; margin-bottom: 2px;">
              <div style="display: inline-flex; gap: 4px;">
                <button type="button" class="round-default-assign-all-btn" style="padding: 2px 8px; font-size: 0.68rem; font-weight: 800; border-radius: 5px; border: 1px solid ${round.item_default_assign !== 'none' ? '#4F46E5' : '#CBD5E1'}; ${round.item_default_assign !== 'none' ? 'background: #EEF2FF; color: #4F46E5;' : 'background: white; color: #475569;'}; cursor: pointer;" title="모든 세부 항목에 전체 인원 포함">👥 전원 포함</button>
                <button type="button" class="round-default-assign-none-btn" style="padding: 2px 8px; font-size: 0.68rem; font-weight: 800; border-radius: 5px; border: 1px solid ${round.item_default_assign === 'none' ? '#4F46E5' : '#CBD5E1'}; ${round.item_default_assign === 'none' ? 'background: #EEF2FF; color: #4F46E5;' : 'background: white; color: #475569;'}; cursor: pointer;" title="모든 세부 항목에서 인원 선택 해제">👤 전원 제외</button>
              </div>
            </div>
            ` : ''}

            <div class="round-items-list" style="display: flex; flex-direction: column; gap: 10px;"></div>

            ${isHostMode && round.items.length > 0 ? `
            <div style="display: flex; justify-content: flex-start; align-items: center; margin-top: 6px;">
              <button type="button" class="btn btn-outline btn-sm round-add-item-btn" style="font-size: 0.76rem; font-weight: 800; padding: 5px 12px; border-radius: 6px; color: #4F46E5; border: 1px dashed #A5B4FC; background: #FFFFFF; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
                ➕ 세부 항목 추가
              </button>
            </div>
            ` : ''}
          </div>

          ${round.items.length === 0 ? `
            <div style="padding: 14px 10px; text-align: center; border: 1px dashed #C7D2FE; border-radius: 8px; background: #FFFFFF; margin-top: 4px;">
              <p style="font-size: 0.78rem; color: #4338CA; margin-bottom: 8px; font-weight: 600;">
                아직 등록된 세부 항목이 없습니다.<br>
                영수증 사진을 업로드하거나 세부 항목을 추가해 보세요.
              </p>
              ${isHostMode ? `
              <div style="display: flex; justify-content: center; gap: 8px;">
                <button type="button" class="btn btn-outline btn-sm round-add-item-btn" style="font-size: 0.76rem; font-weight: 800; padding: 4px 12px; border-radius: 6px; color: #4F46E5; border: 1px solid #A5B4FC; background: #EEF2FF;">
                  ➕ 세부 항목 직접 추가
                </button>
              </div>
              ` : ''}
            </div>
          ` : ''}

          <!-- 영수증 총 합계 라인 (영수증 하단 집계) -->
          <div style="margin-top: 12px; background: #FFFFFF; border: 1.5px solid #C7D2FE; border-radius: 10px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);">
            <div style="display: flex; align-items: center; gap: 6px; white-space: nowrap; flex-shrink: 0;">
              <span style="font-size: 0.92rem; font-weight: 900; color: #1E293B; white-space: nowrap;">🧾 합계 금액</span>
              ${round.items.length > 0 ? `
                <span style="font-size: 0.68rem; color: #059669; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 2px 6px; border-radius: 4px; font-weight: 800; white-space: nowrap;">
                  ✓ 자동반영
                </span>
              ` : ''}
            </div>
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
              ${isHostMode ? `
                <input type="number" class="round-expense-input" value="${round.expense > 0 ? round.expense : ''}" placeholder="0" min="0" step="100" style="width: 100px; padding: 3px 6px; font-size: 1.18rem; font-weight: 900; text-align: right; color: #0F172A; background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 6px; outline: none; -moz-appearance: textfield; appearance: textfield;">
                <span style="font-size: 0.92rem; font-weight: 800; color: #334155; white-space: nowrap;">원</span>
              ` : `
                <span style="font-size: 1.22rem; font-weight: 900; color: #4F46E5; white-space: nowrap;">${round.expense > 0 ? round.expense.toLocaleString() : '0'}</span>
                <span style="font-size: 0.92rem; font-weight: 800; color: #334155; white-space: nowrap;">원</span>
              `}
            </div>
          </div>
        </div>

        <!-- [결제자 및 입금 계좌 설정] -->
        ${isHostMode ? `
        <div style="background: #F0F7FF; border: 1px solid #BFDBFE; border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; box-shadow: 0 1px 3px rgba(59, 130, 246, 0.04);">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.84rem; font-weight: 800; color: #1D4ED8;">💳 개별 계좌 등록</span>
              <span style="font-size: 0.72rem; color: #2563EB; font-weight: 600;">(이 차수 전용 입금처)</span>
            </div>
            <label style="display: flex; align-items: center; cursor: pointer; user-select: none;">
              <span class="toggle-switch">
                <input type="checkbox" class="round-custom-account-toggle" ${isCustomAcc ? 'checked' : ''}>
                <span class="slider"></span>
              </span>
            </label>
          </div>

          <div class="round-custom-account-box" style="display: ${isCustomAcc ? 'flex' : 'none'}; flex-direction: column; gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px dashed #BFDBFE;">
            <div style="display: flex; gap: 8px;">
              <select class="round-bank-select input-select" style="padding: 6px 8px; font-size: 0.8rem; flex: 1; border-radius: 8px; border: 1px solid #BFDBFE; background: white; font-weight: 600;">
                ${BANK_OPTIONS.map(b => `<option value="${b}" ${b === round.bank_name ? 'selected' : ''}>${b}</option>`).join('')}
              </select>
              <input type="text" class="round-holder-input input-text" placeholder="예금주 (예: 홍길동)" value="${escapeHtml(round.account_holder || '')}" style="padding: 6px 8px; font-size: 0.8rem; flex: 1; border-radius: 8px; border: 1px solid #BFDBFE; font-weight: 600;">
            </div>
            <input type="text" class="round-account-input input-text" placeholder="입금 계좌번호 (예: 110-123-456789)" value="${escapeHtml(round.account_number || '')}" style="padding: 6px 10px; font-size: 0.84rem; border-radius: 8px; border: 1px solid #BFDBFE; font-weight: 600;">
          </div>
        </div>
        ` : (isCustomAcc && round.account_number ? `
        <div style="background: #F0F7FF; border: 1px solid #BFDBFE; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; font-size: 0.82rem; color: #1D4ED8; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 1px 3px rgba(59, 130, 246, 0.04);">
          <span>💳 이 차수 개별 계좌: <strong>${escapeHtml(round.bank_name || '은행')} ${escapeHtml(round.account_number)}</strong> ${round.account_holder ? `(예금주: ${escapeHtml(round.account_holder)})` : ''}</span>
        </div>
        ` : '')}

        <!-- [이 차수 참석자] -->
        <div style="background: #F0FDF4; border: 1px solid #A7F3D0; border-radius: 10px; padding: 10px 12px; box-shadow: 0 1px 3px rgba(16, 185, 129, 0.04);">
          <div class="round-attendees-header" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 0.82rem; font-weight: 800; color: #065F46;">👥 이 차수 참석자 (${count}명)</span>
            </div>
            <span class="round-attendees-toggle-icon" style="font-size: 0.72rem; color: #047857; background: #DCFCE7; border: 1px solid #A7F3D0; border-radius: 6px; padding: 2px 8px; font-weight: 800;">
              ${round._attendeesCollapsed ? '▶ 펼치기' : '▼ 접기'}
            </span>
          </div>
          <div class="round-attendees-collapsible-body" id="attendees-body-${rIndex}" style="margin-top: 8px; display: ${round._attendeesCollapsed ? 'none' : 'block'};">
            ${isHostMode ? `
              <p style="font-size: 0.72rem; color: #047857; margin-bottom: 6px; font-weight: 600;">
                터치하여 이 차수에 포함(✓)하거나 제외(＋)할 수 있습니다.
              </p>
            ` : `
              <p style="font-size: 0.72rem; color: #047857; margin-bottom: 6px; font-weight: 600;">
                이 차수에 함께한 참석자 명단입니다.
              </p>
            `}
            <div class="attendee-chips" id="chips-${rIndex}" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px;"></div>

            ${isHostMode ? `
            <!-- 이 차수에 기타 참석자 직접 추가 -->
            <div style="display: flex; gap: 6px; align-items: center; margin-top: 8px; padding-top: 6px; border-top: 1px dashed #A7F3D0;">
              <input type="text" class="round-add-member-input input-text" placeholder="기타 참석자 닉네임" maxlength="15" style="padding: 4px 8px; font-size: 0.74rem; width: 130px; border-radius: 6px; border: 1px solid #A7F3D0; background: #FFFFFF;">
              <button type="button" class="btn btn-sm round-add-member-btn" style="font-size: 0.72rem; padding: 4px 8px; white-space: nowrap; border-radius: 6px; background: #059669; color: #FFFFFF; font-weight: 700; border: none;">+ 직접 추가</button>
            </div>
            ` : ''}
          </div>
        </div>

        <!-- 영수증 바코드 & 하단 안내 문구 -->
        <div style="display: flex; flex-direction: column; align-items: center; margin-top: 14px; padding-top: 10px; border-top: 1px dashed #CBD5E1; gap: 4px;">
          <div style="display: flex; gap: 2px; height: 18px; align-items: stretch; opacity: 0.45;" aria-hidden="true">
            <span style="width: 2px; background: #1E293B;"></span>
            <span style="width: 4px; background: #1E293B;"></span>
            <span style="width: 1px; background: #1E293B;"></span>
            <span style="width: 3px; background: #1E293B;"></span>
            <span style="width: 2px; background: #1E293B;"></span>
            <span style="width: 5px; background: #1E293B;"></span>
            <span style="width: 1px; background: #1E293B;"></span>
            <span style="width: 3px; background: #1E293B;"></span>
            <span style="width: 4px; background: #1E293B;"></span>
            <span style="width: 2px; background: #1E293B;"></span>
            <span style="width: 1px; background: #1E293B;"></span>
            <span style="width: 3px; background: #1E293B;"></span>
            <span style="width: 5px; background: #1E293B;"></span>
            <span style="width: 2px; background: #1E293B;"></span>
            <span style="width: 4px; background: #1E293B;"></span>
            <span style="width: 1px; background: #1E293B;"></span>
            <span style="width: 2px; background: #1E293B;"></span>
            <span style="width: 3px; background: #1E293B;"></span>
            <span style="width: 1px; background: #1E293B;"></span>
            <span style="width: 4px; background: #1E293B;"></span>
            <span style="width: 2px; background: #1E293B;"></span>
          </div>
          <div style="font-size: 0.64rem; color: #64748B; font-family: monospace; letter-spacing: 1.5px; font-weight: 700;">
            ALLMEET SETTLEMENT RECEIPT
          </div>
        </div>
      `;

      // 0. 이 차수 참석자 접기/펼치기 토글 이벤트
      const attendeesHeader = card.querySelector('.round-attendees-header');
      const attendeesBody = card.querySelector('.round-attendees-collapsible-body');
      const toggleIcon = card.querySelector('.round-attendees-toggle-icon');
      if (attendeesHeader && attendeesBody && toggleIcon) {
        attendeesHeader.addEventListener('click', (e) => {
          // input이나 button 클릭 시에는 토글 방지
          if (e.target.closest('input') || e.target.closest('button')) return;
          round._attendeesCollapsed = !round._attendeesCollapsed;
          if (round._attendeesCollapsed) {
            attendeesBody.style.display = 'none';
            toggleIcon.textContent = '▶ 펼치기';
          } else {
            attendeesBody.style.display = 'block';
            toggleIcon.textContent = '▼ 접기';
          }
        });
      }

      // 1. 이 차수 참석자 칩 렌더링
      const chipsContainer = card.querySelector(`#chips-${rIndex}`);
      if (chipsContainer) {
        if (isHostMode) {
          const allCandidates = Array.from(candidateAttendeesSet);
          allCandidates.forEach(name => {
            const isSelected = round.attendees.includes(name);
            const chip = document.createElement('span');
            chip.className = `attendee-toggle-pill ${isSelected ? 'active' : ''}`;
            chip.textContent = `${isSelected ? '✓ ' : '＋ '}${name}`;
            chip.title = isSelected ? '클릭 시 이 차수에서 제외' : '클릭 시 이 차수에 참석';
            chip.addEventListener('click', () => {
              if (isSelected) {
                round.attendees = round.attendees.filter(a => a !== name);
                // 세부 항목에서도 제거
                round.items.forEach(it => {
                  if (Array.isArray(it.assigned_members)) {
                    it.assigned_members = it.assigned_members.filter(m => m !== name);
                  }
                });
              } else {
                round.attendees.push(name);
              }
              renderRoundsList();
              const { personalCosts, personalRounds } = calculateAndRenderSummary();
              updateNicknameSelector(personalCosts);
              renderMySettlementCard(personalCosts, personalRounds);
              renderHostDashboard(personalCosts, personalRounds);
              markUnsavedChanges(true);
            });
            chipsContainer.appendChild(chip);
          });
        } else {
          // 참여자 뷰: 이 차수에 함께한 참석자 명단을 읽기 전용 뱃지로 표시
          (round.attendees || []).forEach(name => {
            const chip = document.createElement('span');
            chip.style.cssText = 'background: #F1F5F9; color: #334155; font-size: 0.74rem; font-weight: 600; padding: 3px 8px; border-radius: 12px; border: 1px solid #CBD5E1; display: inline-flex; align-items: center; gap: 3px;';
            chip.textContent = `👤 ${name}`;
            chipsContainer.appendChild(chip);
          });
        }
      }

      // 2. 이 차수 기타 참석자 직접 추가 이벤트
      const addMemberInput = card.querySelector('.round-add-member-input');
      const addMemberBtn = card.querySelector('.round-add-member-btn');
      if (addMemberBtn && addMemberInput) {
        const handleAddMember = () => {
          const name = addMemberInput.value.trim();
          if (!name) return;
          if (!isValidMember(name)) {
            showToast('올바른 참석자 이름을 입력해 주세요.');
            return;
          }
          candidateAttendeesSet.add(name);
          if (!round.attendees.includes(name)) {
            round.attendees.push(name);
          }
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          updateNicknameSelector(personalCosts);
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
          markUnsavedChanges(true);
          showToast(`'${name}' 님이 ${round.round_title} 참석자로 추가되었습니다.`);
        };
        addMemberBtn.addEventListener('click', handleAddMember);
        addMemberInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleAddMember();
          }
        });
      }

      // 3. 영수증 스캔 및 사진 촬영/업로드
      const fileInput = card.querySelector('.round-receipt-file-input');
      const scanBtn = card.querySelector('.round-scan-receipt-btn');
      const manualItemBtn = card.querySelector('.round-manual-item-btn');
      const ocrLoading = card.querySelector('.round-ocr-loading');

      if (scanBtn && fileInput) {
        scanBtn.addEventListener('click', () => {
          fileInput.click();
        });
      }

      const processReceiptOcr = async (file) => {
        if (!file) return;

        if (ocrLoading) ocrLoading.style.display = 'flex';
        const formData = new FormData();
        formData.append('file', file);

        try {
          const res = await fetch(`/api/meetings/${MEETING_ID}/rounds/${round.round_no || (rIndex + 1)}/receipt`, {
            method: 'POST',
            body: formData
          });
          const data = await res.json();
          if (res.ok && data.success) {
            round.receipt_img_url = data.receipt_img_url || '';
            round.items = (data.items || []).map(it => ({
              item_name: it.item_name || '세부 항목',
              item_price: parseInt(it.item_price, 10) || 0,
              item_quantity: parseInt(it.item_quantity, 10) || 1,
              assigned_members: (round.item_default_assign === 'none') ? [] : [...round.attendees]
            }));
            const itemsSum = round.items.reduce((acc, it) => acc + ((parseInt(it.item_price, 10) || 0) * (parseInt(it.item_quantity, 10) || 1)), 0);
            if (itemsSum > 0) {
              round.expense = itemsSum;
            } else if (data.total_amount > 0) {
              round.expense = data.total_amount;
            }
            showToast('🧾 영수증 스캔 완료! 세부 항목이 자동으로 채워졌습니다.');
            renderRoundsList();
            const { personalCosts, personalRounds } = calculateAndRenderSummary();
            renderMySettlementCard(personalCosts, personalRounds);
            renderHostDashboard(personalCosts, personalRounds);
            markUnsavedChanges(true);
          } else {
            showToast(data.message || '영수증 스캔 분석에 실패했습니다.');
          }
        } catch (err) {
          showToast('영수증 스캔 처리 중 오류가 발생했습니다.');
        } finally {
          if (ocrLoading) ocrLoading.style.display = 'none';
          if (fileInput) fileInput.value = '';
        }
      };

      if (fileInput) {
        fileInput.addEventListener('change', (e) => {
          processReceiptOcr(e.target.files[0]);
        });
      }

      // 4. 항목 직접 기입 버튼
      if (manualItemBtn) {
        manualItemBtn.addEventListener('click', () => {
          round.items.push({
            item_name: '',
            item_price: 0,
            item_quantity: 1,
            assigned_members: (round.item_default_assign === 'none') ? [] : [...round.attendees]
          });
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
          markUnsavedChanges(true);
          setTimeout(() => {
            const updatedCard = roundsListContainer.children[rIndex];
            if (updatedCard) {
              const itemInputs = updatedCard.querySelectorAll('.item-name-input');
              if (itemInputs.length > 0) {
                itemInputs[itemInputs.length - 1].focus();
              }
            }
          }, 50);
        });
      }

      // 4-1. 차수별 세부 항목 인원 배정 일괄 제어 이벤트
      const defaultAssignAllBtn = card.querySelector('.round-default-assign-all-btn');
      const defaultAssignNoneBtn = card.querySelector('.round-default-assign-none-btn');
      const batchAssignAllBtn = card.querySelector('.round-batch-assign-all-btn');
      const batchAssignNoneBtn = card.querySelector('.round-batch-assign-none-btn');

      if (defaultAssignAllBtn) {
        defaultAssignAllBtn.addEventListener('click', () => {
          round.item_default_assign = 'all';
          round.items.forEach(it => {
            it.assigned_members = [...round.attendees];
          });
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
          markUnsavedChanges(true);
          showToast(`${round.round_title}: 현재 및 새 항목 인원을 '다 포함'으로 설정했습니다.`);
        });
      }
      if (defaultAssignNoneBtn) {
        defaultAssignNoneBtn.addEventListener('click', () => {
          round.item_default_assign = 'none';
          round.items.forEach(it => {
            it.assigned_members = [];
          });
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
          markUnsavedChanges(true);
          showToast(`${round.round_title}: 현재 및 새 항목 인원을 '다 제외'로 설정했습니다.`);
        });
      }
      if (batchAssignAllBtn) {
        batchAssignAllBtn.addEventListener('click', () => {
          round.items.forEach(it => {
            it.assigned_members = [...round.attendees];
          });
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
          markUnsavedChanges(true);
          showToast(`${round.round_title}: 모든 세부 항목에 전체 인원을 포함했습니다.`);
        });
      }
      if (batchAssignNoneBtn) {
        batchAssignNoneBtn.addEventListener('click', () => {
          round.items.forEach(it => {
            it.assigned_members = [];
          });
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
          markUnsavedChanges(true);
          showToast(`${round.round_title}: 모든 세부 항목의 인원 선택을 해제했습니다.`);
        });
      }

      // 5. 영수증 이미지 클릭 & 삭제
      const previewImg = card.querySelector('.round-receipt-preview-img');
      const viewReceiptBtn = card.querySelector('.round-view-receipt-btn');
      if (previewImg) {
        previewImg.addEventListener('click', () => openReceiptModal(round.receipt_img_url));
      }
      if (viewReceiptBtn) {
        viewReceiptBtn.addEventListener('click', () => openReceiptModal(round.receipt_img_url));
      }
      const delReceiptBtn = card.querySelector('.round-delete-receipt-btn');
      if (delReceiptBtn) {
        delReceiptBtn.addEventListener('click', () => {
          promptDeleteReceipt(round);
        });
      }

      // 6. 세부 항목 렌더링
      const itemsListContainer = card.querySelector('.round-items-list');
      if (itemsListContainer && round.items.length > 0) {
        round.items.forEach((it, itIdx) => {
          const itPrice = parseInt(it.item_price, 10) || 0;
          const itQty = parseInt(it.item_quantity, 10) || 1;
          const itSubtotal = itPrice * itQty;
          const isDiscount = itPrice < 0 || itSubtotal < 0 || (it.item_name && (it.item_name.includes('할인') || it.item_name.includes('쿠폰')));
          const isAmbiguous = Boolean(it.is_ambiguous);

          const itemCard = document.createElement('div');
          let cardStyle = '';
          if (isAmbiguous) {
            cardStyle = 'background: #FFFBEB; border: 1.5px dashed #F59E0B; border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 7px; box-shadow: 0 1px 4px rgba(245, 158, 11, 0.08);';
          } else if (isDiscount) {
            cardStyle = 'background: #F0FDF4; border: 1.5px dashed #86EFAC; border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 7px; box-shadow: 0 1px 3px rgba(22, 163, 74, 0.05);';
          } else {
            cardStyle = 'background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 7px; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);';
          }
          itemCard.style.cssText = cardStyle;

          if (!Array.isArray(it.assigned_members)) {
            it.assigned_members = (round.item_default_assign === 'none') ? [] : [...round.attendees];
          }

          if (isHostMode) {
            if (isDiscount) {
              // 할인 항목 (호스트 뷰): 컴팩트 1행 스타일
              itemCard.innerHTML = `
                <div style="display: flex; gap: 6px; align-items: center; justify-content: space-between;">
                  <div style="display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0;">
                    <span style="font-size: 0.68rem; font-weight: 800; color: #15803D; background: #DCFCE7; border: 1px solid #86EFAC; padding: 2px 6px; border-radius: 4px; white-space: nowrap; flex-shrink: 0;">할인</span>
                    <input type="text" class="item-name-input input-text" value="${escapeHtml(it.item_name || '')}" placeholder="할인 항목명" style="flex: 1; min-width: 60px; padding: 2px 4px; font-size: 0.88rem; font-weight: 700; color: #1E293B; background: transparent; border: none; outline: none; border-radius: 4px;">
                  </div>
                  <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
                    <div style="display: inline-flex; align-items: baseline; gap: 1px;">
                      <input type="number" class="item-price-input input-text" value="${itPrice}" step="100" min="-10000000" style="width: 95px; padding: 1px 2px; font-size: 1.25rem; font-weight: 900; text-align: right; color: #16A34A; background: transparent; border: none; outline: none; -moz-appearance: textfield; appearance: textfield; letter-spacing: -0.02em;">
                      <span style="font-size: 1.02rem; font-weight: 900; color: #16A34A; margin-left: 2px;">원</span>
                    </div>
                    <button type="button" class="delete-item-btn" style="background: none; border: none; color: #CBD5E1; width: 22px; height: 22px; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; padding: 0; border-radius: 4px;" title="항목 삭제">🗑️</button>
                  </div>
                </div>
              `;
            } else {
              // 일반 세부 항목 (호스트 뷰): 총금액이 단가보다 훨씬 크게 돋보이도록 구성
              itemCard.innerHTML = `
                <!-- 1행: 항목명 + [스캔 확인] + [수량/단가] + [총금액] + [삭제] -->
                <div style="display: flex; gap: 6px; align-items: center; justify-content: space-between;">
                  <div style="display: flex; align-items: center; gap: 4px; flex: 1; min-width: 0;">
                    <input type="text" class="item-name-input input-text" value="${escapeHtml(it.item_name || '')}" placeholder="항목명" style="flex: 1; min-width: 60px; padding: 2px 4px; font-size: 0.94rem; font-weight: 800; color: #0F172A; background: transparent; border: none; outline: none; border-radius: 4px;">
                    ${isAmbiguous ? `
                      <span class="ambiguous-badge" style="font-size: 0.62rem; font-weight: 800; color: #B45309; background: #FEF3C7; border: 1px solid #FCD34D; padding: 1px 5px; border-radius: 4px; white-space: nowrap; flex-shrink: 0; cursor: pointer;" title="스캔 보정 항목. 클릭 시 확인 완료 처리">⚠️ 확인</span>
                    ` : ''}
                  </div>
                  <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                    ${itQty > 1 ? `
                      <!-- 단가 정보 (작고 차분하게: 수량 × 단가) -->
                      <div style="display: inline-flex; align-items: center; gap: 2px; background: #F8FAFC; border-radius: 6px; padding: 2px 6px; border: 1px solid #E2E8F0; font-size: 0.74rem; color: #64748B;">
                        <input type="number" class="item-qty-input input-text" value="${itQty}" min="1" style="width: 20px; padding: 0; font-size: 0.74rem; font-weight: 800; text-align: center; background: transparent; border: none; outline: none; -moz-appearance: textfield; appearance: textfield; color: #475569;" title="수량">
                        <span>개 ×</span>
                        <input type="number" class="item-price-input input-text" value="${itPrice}" step="100" min="-10000000" style="width: 60px; padding: 0; font-size: 0.74rem; font-weight: 700; text-align: right; background: transparent; border: none; outline: none; -moz-appearance: textfield; appearance: textfield; color: #64748B;" title="개당 단가">
                        <span>원</span>
                      </div>
                      <!-- 총금액 (단가보다 크게!) -->
                      <strong class="item-total-display" style="font-size: 1.28rem; font-weight: 900; color: #1E1B4B; white-space: nowrap; min-width: 68px; text-align: right; letter-spacing: -0.02em;">${itSubtotal.toLocaleString()}원</strong>
                    ` : `
                      <div style="display: inline-flex; align-items: center; gap: 2px; background: #F8FAFC; border-radius: 6px; padding: 2px 6px; border: 1px solid #E2E8F0;">
                        <input type="number" class="item-qty-input input-text" value="${itQty}" min="1" style="width: 20px; padding: 0; font-size: 0.76rem; font-weight: 800; text-align: center; background: transparent; border: none; outline: none; -moz-appearance: textfield; appearance: textfield; color: #475569;" title="수량">
                        <span style="font-size: 0.72rem; color: #64748B; font-weight: 700;">개</span>
                      </div>
                      <!-- 1개일 때 총금액 (크고 선명하게) -->
                      <div style="display: inline-flex; align-items: baseline; gap: 1px;">
                        <input type="number" class="item-price-input input-text" value="${itPrice}" step="100" min="-10000000" style="width: 95px; padding: 1px 2px; font-size: 1.28rem; font-weight: 900; text-align: right; background: transparent; border: none; outline: none; -moz-appearance: textfield; appearance: textfield; color: #1E1B4B; letter-spacing: -0.02em;" title="금액">
                        <span style="font-size: 1.02rem; font-weight: 900; color: #1E1B4B; margin-left: 2px;">원</span>
                      </div>
                    `}
                    <button type="button" class="delete-item-btn" style="background: none; border: none; color: #CBD5E1; width: 22px; height: 22px; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; padding: 0; border-radius: 4px;" title="항목 삭제">🗑️</button>
                  </div>
                </div>
                <!-- 2행: 참여 인원 칩 배열 -->
                <div style="display: flex; align-items: center; gap: 6px; width: 100%; padding: 6px 8px; background: #F8FAFC; border: 1px solid #EEF2F6; border-radius: 8px;">
                  <span style="font-size: 0.68rem; font-weight: 800; color: #64748B; white-space: nowrap; flex-shrink: 0;">👥 함께 분할:</span>
                  <div class="item-assigned-chips" style="display: flex; align-items: center; gap: 4px; flex-wrap: wrap; flex: 1;"></div>
                </div>
              `;
            }

            // 참여 인원 토글 칩 (일반 품목일 때만 렌더링 - 컴팩트 칩 스타일)
            const assignedChips = itemCard.querySelector('.item-assigned-chips');
            if (assignedChips && !isDiscount) {
              round.attendees.forEach(mem => {
                const isAssigned = it.assigned_members.includes(mem);
                const chip = document.createElement('span');
                chip.className = `subitem-member-chip ${isAssigned ? 'active' : ''}`;
                chip.textContent = `${isAssigned ? '✓ ' : '＋ '}${mem}`;
                chip.title = isAssigned ? '클릭 시 이 항목 정산에서 제외' : '클릭 시 이 항목 정산에 포함';
                chip.addEventListener('click', () => {
                  if (isAssigned) {
                    it.assigned_members = it.assigned_members.filter(m => m !== mem);
                  } else {
                    it.assigned_members.push(mem);
                  }
                  renderRoundsList();
                  const { personalCosts, personalRounds } = calculateAndRenderSummary();
                  renderMySettlementCard(personalCosts, personalRounds);
                  renderHostDashboard(personalCosts, personalRounds);
                  markUnsavedChanges(true);
                });
                assignedChips.appendChild(chip);
              });
            }

            // 인풋 수정 리스너
            const nameInp = itemCard.querySelector('.item-name-input');
            if (nameInp) {
              nameInp.addEventListener('change', (e) => {
                it.item_name = e.target.value.trim() || '항목';
                it.is_ambiguous = false;
                renderRoundsList();
                const { personalCosts, personalRounds } = calculateAndRenderSummary();
                renderMySettlementCard(personalCosts, personalRounds);
                renderHostDashboard(personalCosts, personalRounds);
                markUnsavedChanges(true);
              });
            }

            // 모호한 스캔 확인 배지 클릭 시 확인 완료 처리
            const ambBadge = itemCard.querySelector('.ambiguous-badge');
            if (ambBadge) {
              ambBadge.addEventListener('click', () => {
                it.is_ambiguous = false;
                renderRoundsList();
                markUnsavedChanges(true);
              });
            }

            const qtyInp = itemCard.querySelector('.item-qty-input');
            if (qtyInp) {
              qtyInp.addEventListener('input', (e) => {
                it.item_quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
                syncRoundExpenseFromItems(round);
                const { personalCosts, personalRounds } = calculateAndRenderSummary();
                renderMySettlementCard(personalCosts, personalRounds);
                renderHostDashboard(personalCosts, personalRounds);
                markUnsavedChanges(true);
              });
              qtyInp.addEventListener('change', (e) => {
                it.item_quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
                syncRoundExpenseFromItems(round);
                renderRoundsList();
                const { personalCosts, personalRounds } = calculateAndRenderSummary();
                renderMySettlementCard(personalCosts, personalRounds);
                renderHostDashboard(personalCosts, personalRounds);
                markUnsavedChanges(true);
              });
            }

            const priceInp = itemCard.querySelector('.item-price-input');
            if (priceInp) {
              priceInp.addEventListener('input', (e) => {
                const rawVal = e.target.value.trim();
                if (rawVal === '-' || rawVal === '') return;
                it.item_price = parseInt(rawVal, 10) || 0;
                if (isDiscount) it.item_quantity = 1;
                syncRoundExpenseFromItems(round);
                const { personalCosts, personalRounds } = calculateAndRenderSummary();
                renderMySettlementCard(personalCosts, personalRounds);
                renderHostDashboard(personalCosts, personalRounds);
                markUnsavedChanges(true);
              });
              priceInp.addEventListener('change', (e) => {
                it.item_price = parseInt(e.target.value, 10) || 0;
                if (isDiscount) it.item_quantity = 1;
                syncRoundExpenseFromItems(round);
                renderRoundsList();
                const { personalCosts, personalRounds } = calculateAndRenderSummary();
                renderMySettlementCard(personalCosts, personalRounds);
                renderHostDashboard(personalCosts, personalRounds);
                markUnsavedChanges(true);
              });
            }

            // 삭제 버튼
            const delItemBtn = itemCard.querySelector('.delete-item-btn');
            if (delItemBtn) {
              delItemBtn.addEventListener('click', () => {
                round.items.splice(itIdx, 1);
                syncRoundExpenseFromItems(round);
                renderRoundsList();
                const { personalCosts, personalRounds } = calculateAndRenderSummary();
                renderMySettlementCard(personalCosts, personalRounds);
                renderHostDashboard(personalCosts, personalRounds);
                markUnsavedChanges(true);
              });
            }
          } else {
            // 참여자 뷰: 읽기 전용 깔끔한 세부 항목 카드
            if (isDiscount) {
              itemCard.innerHTML = `
                <div style="display: flex; gap: 6px; align-items: center; justify-content: space-between;">
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <span style="font-size: 0.66rem; font-weight: 800; color: #15803D; background: #DCFCE7; border: 1px solid #86EFAC; padding: 1.5px 5px; border-radius: 4px; white-space: nowrap; flex-shrink: 0;">할인</span>
                    <span style="font-size: 0.94rem; font-weight: 800; color: #1E293B;">${escapeHtml(it.item_name || '할인 항목')}</span>
                  </div>
                  <span style="font-size: 1.25rem; font-weight: 900; color: #16A34A; white-space: nowrap; letter-spacing: -0.02em;">${itSubtotal.toLocaleString()}원</span>
                </div>
              `;
            } else {
              itemCard.innerHTML = `
                <div style="display: flex; gap: 6px; align-items: center; justify-content: space-between;">
                  <div style="display: flex; align-items: center; gap: 5px; flex: 1; min-width: 0;">
                    <span style="font-size: 0.94rem; font-weight: 800; color: #0F172A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(it.item_name || '세부 항목')}</span>
                    ${isAmbiguous ? `
                      <span style="font-size: 0.62rem; font-weight: 800; color: #B45309; background: #FEF3C7; border: 1px solid #FCD34D; padding: 1px 5px; border-radius: 4px; white-space: nowrap; flex-shrink: 0;">⚠️ 확인</span>
                    ` : ''}
                    <span style="font-size: 0.72rem; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; padding: 1.5px 6px; border-radius: 4px; white-space: nowrap; flex-shrink: 0; font-weight: 600;">${itQty}개 × ${itPrice.toLocaleString()}원</span>
                  </div>
                  <span style="font-size: 1.28rem; font-weight: 900; color: #1E1B4B; white-space: nowrap; flex-shrink: 0; letter-spacing: -0.02em;">${itSubtotal.toLocaleString()}원</span>
                </div>
                <div style="display: flex; align-items: center; gap: 6px; width: 100%; padding: 5px 8px; background: #F8FAFC; border: 1px solid #EEF2F6; border-radius: 8px;">
                  <span style="font-size: 0.68rem; color: #64748B; font-weight: 800; white-space: nowrap; flex-shrink: 0;">👥 함께 분할:</span>
                  <div style="display: flex; align-items: center; gap: 3px; flex-wrap: wrap; flex: 1;">
                    ${(it.assigned_members && it.assigned_members.length > 0 ? it.assigned_members : round.attendees).map(m => `<span class="subitem-member-chip active" style="cursor: default; transform: none; box-shadow: none;">✓ ${escapeHtml(m)}</span>`).join('')}
                  </div>
                </div>
              `;
            }
          }

          itemsListContainer.appendChild(itemCard);
        });
      }

      // 세부 항목 직접 추가 버튼 (빈 상태 또는 리스트 하단)
      card.querySelectorAll('.round-add-item-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          round.items.push({
            item_name: '',
            item_price: 0,
            item_quantity: 1,
            assigned_members: (round.item_default_assign === 'none') ? [] : [...round.attendees]
          });
          syncRoundExpenseFromItems(round);
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
          markUnsavedChanges(true);
          setTimeout(() => {
            const updatedCard = roundsListContainer.children[rIndex];
            if (updatedCard) {
              const itemInputs = updatedCard.querySelectorAll('.item-name-input');
              if (itemInputs.length > 0) {
                itemInputs[itemInputs.length - 1].focus();
              }
            }
          }, 50);
        });
      });

      // 개별 계좌 토글 이벤트
      const toggle = card.querySelector('.round-custom-account-toggle');
      const customBox = card.querySelector('.round-custom-account-box');
      if (toggle && customBox) {
        toggle.addEventListener('change', (e) => {
          round.is_custom_account = e.target.checked;
          customBox.style.display = e.target.checked ? 'flex' : 'none';
          if (!e.target.checked) {
            round.bank_name = masterAccount.bank_name;
            round.account_number = masterAccount.account_number;
            round.account_holder = masterAccount.account_holder;
          }
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
        });
      }

      const rBankSelect = card.querySelector('.round-bank-select');
      if (rBankSelect) {
        rBankSelect.addEventListener('change', (e) => {
          round.bank_name = e.target.value;
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
        });
      }

      const rHolderInput = card.querySelector('.round-holder-input');
      if (rHolderInput) {
        rHolderInput.addEventListener('input', (e) => {
          round.account_holder = e.target.value.trim();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
        });
      }

      const rAccountInput = card.querySelector('.round-account-input');
      if (rAccountInput) {
        rAccountInput.addEventListener('input', (e) => {
          round.account_number = e.target.value.trim();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
        });
      }

      // 제목 수정 이벤트
      const titleInput = card.querySelector('.round-title-input');
      if (titleInput) {
        titleInput.addEventListener('change', (e) => {
          round.round_title = e.target.value.trim() || `${rIndex + 1}차`;
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
        });
      }

      // 금액 수정 이벤트
      const expenseInput = card.querySelector('.round-expense-input');
      if (expenseInput) {
        expenseInput.addEventListener('input', (e) => {
          round.expense = parseInt(e.target.value, 10) || 0;
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
        });
      }

      // 차수 삭제
      const delBtn = card.querySelector('.delete-round-btn');
      if (delBtn) {
        delBtn.addEventListener('click', () => {
          if (rounds.length <= 1) {
            showToast('최소 1개의 차수는 유지되어야 합니다.');
            return;
          }
          rounds.splice(rIndex, 1);
          renderRoundsList();
          const { personalCosts, personalRounds } = calculateAndRenderSummary();
          updateNicknameSelector(personalCosts);
          renderMySettlementCard(personalCosts, personalRounds);
          renderHostDashboard(personalCosts, personalRounds);
        });
      }

      roundsListContainer.appendChild(card);
    });
  }

  function calculateAndRenderSummary() {
    let totalExpense = 0;
    const personalCosts = {};
    const personalRounds = {};
    const allAttendingSet = new Set();

    rounds.forEach((round, rIndex) => {
      totalExpense += round.expense;
      const roundTitle = round.round_title || `${rIndex + 1}차`;
      const roundAttendees = round.attendees || [];
      const hasItems = Array.isArray(round.items) && round.items.length > 0;

      if (hasItems) {
        let itemsTotal = 0;
        round.items.forEach(it => {
          const itPrice = parseInt(it.item_price, 10) || 0;
          const itQty = parseInt(it.item_quantity, 10) || 1;
          const lineTotal = itPrice * itQty;
          itemsTotal += lineTotal;

          const isItemDiscount = lineTotal < 0 || itPrice < 0 || (it.item_name && (it.item_name.includes('할인') || it.item_name.includes('쿠폰')));
          const assigned = isItemDiscount
            ? roundAttendees
            : (Array.isArray(it.assigned_members) && it.assigned_members.length > 0 ? it.assigned_members : roundAttendees);

          if (assigned.length > 0 && lineTotal !== 0) {
            const perM = Math.floor(lineTotal / assigned.length);
            assigned.forEach(m => {
              allAttendingSet.add(m);
              personalCosts[m] = (personalCosts[m] || 0) + perM;
              if (!personalRounds[m]) personalRounds[m] = [];
              if (!personalRounds[m].includes(roundTitle)) personalRounds[m].push(roundTitle);
            });
          }
        });

        // 잔여금 배분 (지출 총액이 항목 총합보다 클 경우)
        if (round.expense > itemsTotal && roundAttendees.length > 0) {
          const diff = round.expense - itemsTotal;
          const perRemainder = Math.floor(diff / roundAttendees.length);
          roundAttendees.forEach(m => {
            allAttendingSet.add(m);
            personalCosts[m] = (personalCosts[m] || 0) + perRemainder;
            if (!personalRounds[m]) personalRounds[m] = [];
            if (!personalRounds[m].includes(roundTitle)) personalRounds[m].push(roundTitle);
          });
        }
      } else {
        const count = roundAttendees.length;
        if (count > 0 && round.expense > 0) {
          const perPerson = Math.floor(round.expense / count);
          roundAttendees.forEach(name => {
            allAttendingSet.add(name);
            personalCosts[name] = (personalCosts[name] || 0) + perPerson;
            if (!personalRounds[name]) personalRounds[name] = [];
            if (!personalRounds[name].includes(roundTitle)) personalRounds[name].push(roundTitle);
          });
        }
      }
    });

    // 개인별 최종 분담금 최소 0원 보정
    Object.keys(personalCosts).forEach(k => {
      personalCosts[k] = Math.max(0, personalCosts[k]);
    });

    totalExpenseSummaryText.textContent = totalExpense.toLocaleString();
    if (totalAttendeeSummaryText) {
      totalAttendeeSummaryText.textContent = `(총 ${allAttendingSet.size}명 정산)`;
    }

    if (personalSummaryCard) {
      personalSummaryCard.style.display = 'none';
    }

    return { personalCosts, personalRounds, totalExpense };
  }

  // 닉네임 선택기 변경 시 (해당 참여자 정산 내역 및 송금 카드 갱신)
  if (selectMyNickname) {
    selectMyNickname.addEventListener('change', (e) => {
      selectedNickname = e.target.value;
      try {
        localStorage.setItem(`guest_nickname_${MEETING_ID}`, selectedNickname);
      } catch (err) {}
      const { personalCosts, personalRounds } = calculateAndRenderSummary();
      renderMySettlementCard(personalCosts, personalRounds);
    });
  }

  // 참여자 송금 완료 알림 토글 버튼
  if (mySentToggleBtn) {
    mySentToggleBtn.addEventListener('click', async () => {
      if (!selectedNickname) {
        showToast('참여자를 선택해 주세요.');
        return;
      }
      const curState = (memberStates[selectedNickname]?.transfer_status || 'PENDING').toUpperCase();
      const targetState = (curState === 'SENT') ? 'PENDING' : 'SENT';

      // 현재 선택된 닉네임을 로컬스토리지에 저장하여 세션 유지
      try {
        localStorage.setItem(`guest_nickname_${MEETING_ID}`, selectedNickname);
      } catch (err) {}

      if (targetState === 'SENT') {
        showToast(`💸 '${selectedNickname}' 님의 송금 완료 알림이 주최자에게 전송되었습니다.`);
      } else {
        showToast(`'${selectedNickname}' 님의 송금 완료 알림을 취소했습니다.`);
      }

      await updateMemberStatus(selectedNickname, targetState);
    });
  }

  // 새 차수 추가
  if (addRoundBtn) {
    addRoundBtn.addEventListener('click', (e) => {
      if (e) e.stopPropagation();
      openRoundsCard();
      rounds.push({
        round_no: rounds.length + 1,
        round_title: `${rounds.length + 1}차`,
        expense: 0,
        bank_name: masterAccount.bank_name,
        account_number: masterAccount.account_number,
        account_holder: masterAccount.account_holder,
        is_custom_account: false,
        item_default_assign: 'all',
        attendees: Array.from(candidateAttendeesSet),
        items: [],
        receipt_img_url: ''
      });
      renderRoundsList();
      const { personalCosts, personalRounds } = calculateAndRenderSummary();
      renderMySettlementCard(personalCosts, personalRounds);
      renderHostDashboard(personalCosts, personalRounds);
      markUnsavedChanges(true);

      // 새로 추가된 차수로 부드럽게 스크롤 이동 및 포커스
      setTimeout(() => {
        const roundCards = roundsListContainer.querySelectorAll('.round-card');
        const newCard = roundCards[roundCards.length - 1];
        if (newCard) {
          newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          newCard.style.transition = 'box-shadow 0.3s ease, border-color 0.3s ease';
          newCard.style.boxShadow = '0 0 0 3px rgba(79, 70, 229, 0.35)';
          newCard.style.borderColor = 'var(--primary)';
          setTimeout(() => {
            newCard.style.boxShadow = '';
            newCard.style.borderColor = '';
          }, 1500);

          const titleInput = newCard.querySelector('.round-title-input');
          if (titleInput) {
            titleInput.focus();
            titleInput.select();
          }
        }
      }, 60);
    });
  }

  // 대표 계좌 편집 이벤트 핸들러
  if (editMasterAccountBtn) {
    editMasterAccountBtn.addEventListener('click', () => {
      if (masterAccountEditForm) {
        const isShown = masterAccountEditForm.style.display === 'flex';
        masterAccountEditForm.style.display = isShown ? 'none' : 'flex';
        if (!isShown) {
          if (bankSelect) bankSelect.value = masterAccount.bank_name || '카카오뱅크';
          if (accountHolderInput) accountHolderInput.value = masterAccount.account_holder || '';
          if (accountNumberInput) accountNumberInput.value = masterAccount.account_number || '';
        }
      }
    });
  }

  if (openAddAccountBtn) {
    openAddAccountBtn.addEventListener('click', () => {
      if (masterAccountEditForm) {
        masterAccountEditForm.style.display = 'flex';
        if (bankSelect) bankSelect.value = masterAccount.bank_name || '카카오뱅크';
        if (accountHolderInput) accountHolderInput.value = masterAccount.account_holder || '';
        if (accountNumberInput) accountNumberInput.value = masterAccount.account_number || '';
      }
    });
  }

  if (cancelEditAccountBtn) {
    cancelEditAccountBtn.addEventListener('click', () => {
      if (masterAccountEditForm) masterAccountEditForm.style.display = 'none';
    });
  }

  if (saveMasterAccountBtn) {
    saveMasterAccountBtn.addEventListener('click', async () => {
      const bName = bankSelect ? bankSelect.value.trim() : '카카오뱅크';
      const aNum = accountNumberInput ? accountNumberInput.value.trim() : '';
      const aHolder = accountHolderInput ? accountHolderInput.value.trim() : '';

      if (!aNum) {
        showToast('계좌번호를 입력해 주세요.');
        return;
      }

      masterAccount = {
        bank_name: bName,
        account_number: aNum,
        account_holder: aHolder
      };

      rounds.forEach(r => {
        if (!r.is_custom_account) {
          r.bank_name = bName;
          r.account_number = aNum;
          r.account_holder = aHolder;
        }
      });

      renderMasterAccountCard();
      renderRoundsList();
      if (masterAccountEditForm) masterAccountEditForm.style.display = 'none';
      await saveSettlementData(false);
    });
  }

  // 정산 데이터 저장 함수
  async function saveSettlementData(silent = false) {
    if (!isHost) return;

    let totalExpense = 0;
    rounds.forEach(r => totalExpense += r.expense);

    const allAttendees = new Set();
    rounds.forEach(r => r.attendees.forEach(a => allAttendees.add(a)));
    const attendeeCount = allAttendees.size || 1;

    if (saveSettlementBtn) saveSettlementBtn.disabled = true;

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/settlement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bank_name: masterAccount.bank_name || '카카오뱅크',
          account_number: masterAccount.account_number || '',
          account_holder: masterAccount.account_holder || '',
          total_expense: totalExpense,
          attendee_count: attendeeCount,
          rounds: rounds,
          member_states: memberStates
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        markUnsavedChanges(false);
        if (!silent) {
          showToast('정산 내역이 저장되었습니다.');
        }
        if (data.settlement && data.settlement.updated_at && settlementDateBadge) {
          settlementDateBadge.textContent = `최근 수정: ${data.settlement.updated_at}`;
        }
      } else if (!silent) {
        showToast(data.message || '정산 내역 저장에 실패했습니다.');
      }
    } catch (err) {
      if (!silent) {
        showToast('저장 중 오류가 발생했습니다. 다시 시도해 주세요.');
      }
    } finally {
      if (saveSettlementBtn) saveSettlementBtn.disabled = false;
    }
  }

  if (saveSettlementBtn) {
    saveSettlementBtn.addEventListener('click', () => {
      saveSettlementData(false);
    });
  }

  // 단톡방 정산 안내문 클립보드 원클릭 복사
  copyShareSummaryBtn.addEventListener('click', async () => {
    const meetingName = currentMeeting?.meeting_name || currentMeeting?.title || '모임';
    const shareUrl = `${window.location.origin}/m/${MEETING_ID}/settlement`;

    const text = `[Allmeet] 🎈 즐거운 모임, 정산 시간입니다!\n\n` +
      `안녕하세요! 우리 함께했던 '${meetingName}'의 정산이 완료되었습니다. \n` +
      `▼ 아래 버튼을 누르면 상세 영수증 내역 확인 및 송금 체크가 가능해요 😊\n` +
      ` 🔗 정산 내역 확인 & 송금 체크: ${shareUrl}`;

    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 단톡방 공유용 정산 안내문이 복사되었습니다!');
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('📋 단톡방 공유용 정산 안내문이 복사되었습니다!');
    }
  });


  // 대표 계좌번호 숫자만 복사 버튼들
  if (quickCopyNumBtn) {
    quickCopyNumBtn.addEventListener('click', () => {
      copyCleanAccountNumber(masterAccount.account_number, masterAccount.bank_name, masterAccount.account_holder);
    });
  }
  if (copyMasterAccountCleanBtn) {
    copyMasterAccountCleanBtn.addEventListener('click', () => {
      copyCleanAccountNumber(masterAccount.account_number, masterAccount.bank_name, masterAccount.account_holder);
    });
  }

  // 🔍 내 맞춤 정산 칸 밑 '자세한 내용 확인 안내 배너' 클릭 시 차수별 카드로 이동 및 자동 펼치기
  const mySettlementDetailNotice = document.getElementById('mySettlementDetailNotice');
  if (mySettlementDetailNotice) {
    mySettlementDetailNotice.addEventListener('click', () => {
      openRoundsCard();
      if (roundsCard) {
        roundsCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  if (retryLoadBtn) {
    retryLoadBtn.addEventListener('click', loadSettlementData);
  }

  const resetDemoBtn = document.getElementById('resetDemoBtn');
  if (resetDemoBtn) {
    resetDemoBtn.addEventListener('click', async () => {
      if (!confirm('모임 정산 데이터를 초기 상태(1차~3차, 참여자 5명 및 송금 대기 상태)로 되돌릴까요?')) return;
      if (!confirm('⚠️ 정말로 초기화하시겠습니까? 현재 입력된 영수증 및 모든 정산 변경사항이 초기화됩니다.')) return;
      try {
        const res = await fetch('/api/demo/reset', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          alert('모임 정산 데이터가 초기화되었습니다.');
          location.reload();
        } else {
          alert(data.message || '초기화에 실패했습니다.');
        }
      } catch (err) {
        console.error(err);
        alert('서버 통신 중 오류가 발생했습니다.');
      }
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 역할 뷰 전환 탭 이벤트 리스너
  const settlementCompactHostBtn = document.getElementById('settlementCompactHostBtn');
  const settlementCompactGuestBtn = document.getElementById('settlementCompactGuestBtn');

  if (settlementCompactHostBtn) {
    settlementCompactHostBtn.addEventListener('click', () => {
      if (!isActuallyHost && MEETING_ID !== 'demo-settlement') {
        showToast('⚠️ 모임 주최자 권한(인증 토큰)이 필요합니다.');
        return;
      }
      activeRoleMode = 'host';
      renderSettlementView();
      showToast('주최자 정산 관리 뷰로 전환되었습니다.');
    });
  }

  if (settlementCompactGuestBtn) {
    settlementCompactGuestBtn.addEventListener('click', () => {
      if (hasUnsavedChanges) {
        if (!confirm('수정된 세부 정산 내역이 아직 저장되지 않았습니다.\n변경사항을 저장하지 않고 참여자 뷰로 전환하시겠습니까?')) {
          return;
        }
      }
      activeRoleMode = 'guest';
      renderSettlementView();
      showToast('참여자 정산 및 송금 뷰로 전환되었습니다.');
    });
  }

  if (roleTabHostBtn) {
    roleTabHostBtn.addEventListener('click', () => {
      if (!isActuallyHost && MEETING_ID !== 'demo-settlement') {
        showToast('⚠️ 모임 주최자 권한(인증 토큰)이 필요합니다.');
        return;
      }
      activeRoleMode = 'host';
      renderSettlementView();
      showToast('주최자 정산 관리 뷰로 전환되었습니다.');
    });
  }

  if (roleTabGuestBtn) {
    roleTabGuestBtn.addEventListener('click', () => {
      if (hasUnsavedChanges) {
        if (!confirm('수정된 세부 정산 내역이 아직 저장되지 않았습니다.\n변경사항을 저장하지 않고 참여자 뷰로 전환하시겠습니까?')) {
          return;
        }
      }
      activeRoleMode = 'guest';
      renderSettlementView();
      showToast('참여자 정산 및 송금 뷰로 전환되었습니다.');
    });
  }

  if (returnToHostViewBtn) {
    returnToHostViewBtn.addEventListener('click', () => {
      activeRoleMode = 'host';
      renderSettlementView();
      showToast('주최자 정산 관리 뷰로 복귀했습니다.');
    });
  }

  loadSettlementData();
});
