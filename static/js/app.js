document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('createMeetingForm');
  const meetingNameInput = document.getElementById('meetingName');
  const hostNicknameInput = document.getElementById('hostNickname');
  const hostValidationMsg = document.getElementById('hostValidationMsg');
  const validationMsg = document.getElementById('validationMsg');
  const submitBtn = document.getElementById('submitBtn');
  
  // 보안 및 입장 설정 인풋
  const meetingPasswordInput = document.getElementById('meetingPasswordInput');
  const passwordInfoIcon = document.getElementById('passwordInfoIcon');
  if (passwordInfoIcon) {
    passwordInfoIcon.addEventListener('click', (e) => {
      e.stopPropagation();
      const tip = passwordInfoIcon.parentElement ? passwordInfoIcon.parentElement.querySelector('.custom-tooltip-content') : null;
      if (tip) {
        const isShown = tip.style.display === 'block';
        tip.style.display = isShown ? 'none' : 'block';
      }
    });
    document.addEventListener('click', () => {
      const tip = document.querySelector('.custom-tooltip-content');
      if (tip) tip.style.display = 'none';
    });
  }
  const requireApprovalCheckbox = document.getElementById('requireApprovalCheckbox');
  
  // 일시 입력 (달력 & 시간 피커 및 직접 입력)
  const pickerTimeWrapper = document.getElementById('pickerTimeWrapper');
  const directTimeWrapper = document.getElementById('directTimeWrapper');
  const toggleDirectTimeBtn = document.getElementById('toggleDirectTimeBtn');
  const meetingDate = document.getElementById('meetingDate');
  const meetingTimeVal = document.getElementById('meetingTimeVal');
  const meetingTimeDirect = document.getElementById('meetingTimeDirect');
  const formattedDateTimePreview = document.getElementById('formattedDateTimePreview');
  const previewText = document.getElementById('previewText');
  let isDirectTimeMode = false;

  // --- 모임 이름 이모지 달기 요소 ---
  const toggleEmojiPickerBtn = document.getElementById('toggleEmojiPickerBtn');
  const expandedEmojiPalette = document.getElementById('expandedEmojiPalette');
  const titleEmojiChips = document.querySelectorAll('.title-emoji-chip');
  const paletteEmojiBtns = document.querySelectorAll('.palette-emoji-btn');

  function applyEmojiToMeetingName(emoji) {
    if (!meetingNameInput) return;
    let currentVal = meetingNameInput.value.trim();
    const emojiRegex = /^(\p{Emoji_Presentation}|\p{Extended_Pictographic}|[\u200d\uFE0F\uFE0E])+/u;
    if (emojiRegex.test(currentVal)) {
      currentVal = currentVal.replace(emojiRegex, '').trim();
    }
    meetingNameInput.value = currentVal ? `${emoji} ${currentVal}` : `${emoji} `;
    meetingNameInput.focus();
    if (validationMsg) validationMsg.style.display = 'none';
  }

  titleEmojiChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const emoji = chip.getAttribute('data-emoji');
      if (emoji) applyEmojiToMeetingName(emoji);
    });
  });

  paletteEmojiBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const emoji = btn.textContent.trim();
      if (emoji) applyEmojiToMeetingName(emoji);
    });
  });

  if (toggleEmojiPickerBtn && expandedEmojiPalette) {
    toggleEmojiPickerBtn.addEventListener('click', () => {
      const isHidden = expandedEmojiPalette.style.display === 'none';
      expandedEmojiPalette.style.display = isHidden ? 'grid' : 'none';
      toggleEmojiPickerBtn.textContent = isHidden ? '✕ 이모지 닫기' : '✨ 이모지 더보기';
    });
  }

  const createdResultCard = document.getElementById('createdResultCard');
  const shareUrlInput = document.getElementById('shareUrlInput');
  const shareKakaoOneStopBtn = document.getElementById('shareKakaoOneStopBtn');
  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const copyKakaoMsgBtn = document.getElementById('copyKakaoMsgBtn');
  const goToMeetingBtn = document.getElementById('goToMeetingBtn');
  const toast = document.getElementById('toast');

  const recentMeetingsCard = document.getElementById('recentMeetingsCard');
  const recentMeetingsList = document.getElementById('recentMeetingsList');

  let currentCreatedMeeting = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  // ==========================================
  // 💬 카카오 회원 인증 & 세션 관리 시스템
  // ==========================================
  let currentUser = window.__INITIAL_USER__ || null;
  let pendingActionAfterLogin = null;

  if (!currentUser) {
    try {
      const saved = localStorage.getItem('allmeet_kakao_user');
      if (saved) currentUser = JSON.parse(saved);
    } catch (e) {}
  } else {
    try {
      localStorage.setItem('allmeet_kakao_user', JSON.stringify(currentUser));
    } catch (e) {}
  }

  // 카카오 OAuth 리다이렉트 후 URL 파라미터로 로그인 완료 감지
  let justLoggedInFromKakao = false;
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const paramUserId = urlParams.get('kakao_user_id');
    const paramNick = urlParams.get('kakao_nick');
    const isLoginDone = urlParams.get('login_done') === '1';
    if (paramUserId && paramNick) {
      currentUser = {
        id: paramUserId,
        nickname: decodeURIComponent(paramNick),
        profile_image: null
      };
      localStorage.setItem('allmeet_kakao_user', JSON.stringify(currentUser));
      justLoggedInFromKakao = true;
      window.location.hash = 'host';
    } else if (isLoginDone && !currentUser) {
      // login_done 파라미터는 왔으나 user 파라미터가 없는 경우 세션 체크 대기
      justLoggedInFromKakao = true;
    }
  } catch (e) {}

  const openKakaoLoginModalBtn = document.getElementById('openKakaoLoginModalBtn');
  const kakaoLoginModal = document.getElementById('kakaoLoginModal');
  const closeKakaoLoginModalBtn = document.getElementById('closeKakaoLoginModalBtn');
  const kakaoOfficialLoginBtn = document.getElementById('kakaoOfficialLoginBtn');
  const kakaoDemoLoginBtn = document.getElementById('kakaoDemoLoginBtn');
  const kakaoDemoNicknameInput = document.getElementById('kakaoDemoNicknameInput');
  const kakaoUserHeaderInfo = document.getElementById('kakaoUserHeaderInfo');
  const kakaoHeaderNickname = document.getElementById('kakaoHeaderNickname');
  const kakaoHeaderLogoutBtn = document.getElementById('kakaoHeaderLogoutBtn');
  const gatewayKakaoBanner = document.getElementById('gatewayKakaoBanner');
  const gatewayKakaoStartBtn = document.getElementById('gatewayKakaoStartBtn');

  // 카카오 공식 SDK 초기화
  const kakaoNativeKey = window.KAKAO_NATIVE_APP_KEY || 'c691b00c8897f75490f714b190ab5c8c';
  if (window.Kakao && !window.Kakao.isInitialized()) {
    try {
      window.Kakao.init(kakaoNativeKey);
    } catch (e) {}
  }

  function startKakaoLogin(buttonEl = null, usePopup = false) {
    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.innerHTML = '⏳ 카카오 연결 중...';
      buttonEl.style.opacity = '0.75';
    }
    showToast('💬 카카오 로그인 페이지로 이동합니다...');

    const targetUrl = '/api/auth/kakao/login';
    if (usePopup) {
      const width = 480;
      const height = 680;
      const left = Math.max(0, (window.screen.width - width) / 2);
      const top = Math.max(0, (window.screen.height - height) / 2);
      const popup = window.open(
        targetUrl,
        'KakaoLoginPopup',
        `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,resizable=yes`
      );
      if (!popup || popup.closed || typeof popup.closed === 'undefined') {
        window.location.href = targetUrl;
      }
    } else {
      window.location.href = targetUrl;
    }
  }

  function updateKakaoUI() {
    const isLanding = screenLanding && screenLanding.style.display !== 'none';
    if (currentUser) {
      if (openKakaoLoginModalBtn) openKakaoLoginModalBtn.style.display = 'none';
      if (kakaoUserHeaderInfo) {
        kakaoUserHeaderInfo.style.display = 'flex';
        if (kakaoHeaderNickname) kakaoHeaderNickname.textContent = currentUser.nickname;
      }
      if (gatewayKakaoBanner) gatewayKakaoBanner.style.display = 'none';
      if (hostNicknameInput && !hostNicknameInput.value) {
        hostNicknameInput.value = currentUser.nickname;
      }
    } else {
      if (openKakaoLoginModalBtn) {
        openKakaoLoginModalBtn.style.display = 'inline-flex';
      }
      if (kakaoUserHeaderInfo) kakaoUserHeaderInfo.style.display = 'none';
      if (gatewayKakaoBanner) gatewayKakaoBanner.style.display = 'flex';
    }
  }

  async function checkServerSession() {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (res.ok && data.logged_in && data.user) {
        currentUser = data.user;
        localStorage.setItem('allmeet_kakao_user', JSON.stringify(currentUser));
        updateKakaoUI();
        syncLocalMeetingsToServer();
        renderRecentMeetings();
        if (window.location.hash.toLowerCase() === '#guest') {
          showScreen('main', 'guest', false);
        } else if (window.location.hash.toLowerCase() === '#host') {
          showScreen('main', 'host', false);
        } else {
          showScreen('main', 'my_meetings', false);
        }
      } else if (!currentUser) {
        updateKakaoUI();
        if (window.location.hash.toLowerCase() === '#guest') {
          showScreen('main', 'guest', false);
        } else {
          showScreen('landing', null, false);
        }
      } else {
        updateKakaoUI();
        renderRecentMeetings();
        if (window.location.hash.toLowerCase() === '#guest') {
          showScreen('main', 'guest', false);
        } else if (window.location.hash.toLowerCase() === '#host') {
          showScreen('main', 'host', false);
        } else {
          showScreen('main', 'my_meetings', false);
        }
      }
    } catch (e) {
      updateKakaoUI();
      if (currentUser) {
        renderRecentMeetings();
        showScreen('main', 'my_meetings', false);
      } else {
        showScreen('landing', null, false);
      }
    }
  }

  async function syncLocalMeetingsToServer() {
    if (!currentUser) return;
    try {
      const stored = localStorage.getItem('allmeet_recent_meetings');
      if (!stored) return;
      const list = JSON.parse(stored);
      if (Array.isArray(list) && list.length > 0) {
        await fetch(`/api/users/${currentUser.id}/sync_meetings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recent_meetings: list })
        });
      }
    } catch (e) {}
  }

  function openKakaoModal(reason = '') {
    if (kakaoLoginModal) {
      kakaoLoginModal.style.display = 'flex';
      if (kakaoDemoNicknameInput) {
        kakaoDemoNicknameInput.value = '';
        setTimeout(() => kakaoDemoNicknameInput.focus(), 60);
      }
    }
  }

  function closeKakaoModal() {
    if (kakaoLoginModal) kakaoLoginModal.style.display = 'none';
    pendingActionAfterLogin = null;
  }

  if (openKakaoLoginModalBtn) {
    openKakaoLoginModalBtn.addEventListener('click', (e) => {
      e.preventDefault();
      startKakaoLogin(openKakaoLoginModalBtn);
    });
  }
  if (gatewayKakaoStartBtn) {
    gatewayKakaoStartBtn.addEventListener('click', () => {
      pendingActionAfterLogin = null;
      openKakaoModal();
    });
  }
  if (closeKakaoLoginModalBtn) {
    closeKakaoLoginModalBtn.addEventListener('click', closeKakaoModal);
  }
  if (kakaoLoginModal) {
    kakaoLoginModal.addEventListener('click', (e) => {
      if (e.target === kakaoLoginModal) closeKakaoModal();
    });
  }

  function triggerPromptDemoLogin() {
    const nick = prompt('카카오 계정 닉네임을 입력해 주세요 (1초 간편 로그인):', '모임러');
    if (!nick || !nick.trim()) return;
    completeKakaoLogin(null, nick.trim());
  }

  async function completeKakaoLogin(kakaoId, nickname, profileImg = null) {
    try {
      const res = await fetch('/api/auth/kakao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kakao_id: kakaoId || `kakao_demo_${Math.random().toString(36).substring(2, 10)}`,
          nickname: nickname,
          profile_image: profileImg
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        currentUser = data.user;
        localStorage.setItem('allmeet_kakao_user', JSON.stringify(currentUser));
        closeKakaoModal();
        updateKakaoUI();
        showToast(`💬 '${currentUser.nickname}'님, 카카오 로그인이 완료되었습니다!`);
        await syncLocalMeetingsToServer();
        renderRecentMeetings();

        if (pendingActionAfterLogin === 'host_create') {
          pendingActionAfterLogin = null;
          if (hostNicknameInput) hostNicknameInput.value = currentUser.nickname;
          showScreen('host');
        }
      } else {
        showToast('로그인에 실패했습니다.');
      }
    } catch (e) {
      showToast('로그인 처리 중 통신 오류가 발생했습니다.');
    }
  }

  if (kakaoDemoLoginBtn) {
    kakaoDemoLoginBtn.addEventListener('click', () => {
      const nick = (kakaoDemoNicknameInput ? kakaoDemoNicknameInput.value.trim() : '') || '모임대장';
      completeKakaoLogin(null, nick);
    });
  }

  if (kakaoDemoNicknameInput) {
    kakaoDemoNicknameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const nick = (kakaoDemoNicknameInput.value.trim()) || '모임대장';
        completeKakaoLogin(null, nick);
      }
    });
  }

  if (kakaoOfficialLoginBtn) {
    kakaoOfficialLoginBtn.addEventListener('click', (e) => {
      e.preventDefault();
      startKakaoLogin(kakaoOfficialLoginBtn);
    });
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {}
    currentUser = null;
    localStorage.removeItem('allmeet_kakao_user');
    updateKakaoUI();
    showToast('로그아웃되었습니다.');
    renderRecentMeetings();
    showScreen('landing');
  }

  if (kakaoHeaderLogoutBtn) {
    kakaoHeaderLogoutBtn.addEventListener('click', handleLogout);
  }

  // 달력/시간 포맷팅 함수 (예: 2026년 11월 28일(토) 저녁 07:00)
  function formatSelectedDateTime(dateStr, timeStr) {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return '';
      const year = parts[0];
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month - 1, day);
      const days = ['일', '월', '화', '수', '목', '금', '토'];
      const dayOfWeek = days[d.getDay()];

      let result = `${year}년 ${month}월 ${day}일(${dayOfWeek})`;

      if (timeStr) {
        const timeParts = timeStr.split(':');
        if (timeParts.length >= 2) {
          let hour = parseInt(timeParts[0], 10);
          const min = timeParts[1];
          const period = hour >= 12 ? '오후' : '오전';
          const dispHour = hour % 12 === 0 ? 12 : hour % 12;
          result += ` ${period} ${String(dispHour).padStart(2, '0')}:${min}`;
        }
      }
      return result;
    } catch (e) {
      return dateStr;
    }
  }

  function updateDateTimePreview() {
    if (isDirectTimeMode || !meetingDate) {
      if (formattedDateTimePreview) formattedDateTimePreview.style.display = 'none';
      return;
    }
    const formatted = formatSelectedDateTime(meetingDate.value, meetingTimeVal ? meetingTimeVal.value : '');
    if (formatted && formattedDateTimePreview && previewText) {
      previewText.textContent = formatted;
      formattedDateTimePreview.style.display = 'block';
    } else if (formattedDateTimePreview) {
      formattedDateTimePreview.style.display = 'none';
    }
  }

  // 달력 / 시간 입력 이벤트 리스너
  if (meetingDate) {
    const today = new Date().toISOString().split('T')[0];
    meetingDate.min = today;
    meetingDate.addEventListener('input', updateDateTimePreview);
    meetingDate.addEventListener('change', updateDateTimePreview);
  }
  if (meetingTimeVal) {
    meetingTimeVal.addEventListener('input', updateDateTimePreview);
    meetingTimeVal.addEventListener('change', updateDateTimePreview);
  }

  // 직접 입력 모드 토글
  if (toggleDirectTimeBtn && pickerTimeWrapper && directTimeWrapper) {
    toggleDirectTimeBtn.addEventListener('click', () => {
      isDirectTimeMode = !isDirectTimeMode;
      if (isDirectTimeMode) {
        pickerTimeWrapper.style.display = 'none';
        directTimeWrapper.style.display = 'block';
        toggleDirectTimeBtn.textContent = '📅 달력/시간으로 선택';
        if (meetingTimeDirect) meetingTimeDirect.focus();
      } else {
        pickerTimeWrapper.style.display = 'block';
        directTimeWrapper.style.display = 'none';
        toggleDirectTimeBtn.textContent = '✏️ 직접 텍스트로 입력';
        updateDateTimePreview();
      }
    });
  }

  // ==========================================
  // 일정 조율 / 투표 모드 (PRD: 미니 달력 & 복수 날짜 선택)
  // ==========================================
  const scheduleModeFixedBtn = document.getElementById('scheduleModeFixedBtn');
  const scheduleModePollBtn = document.getElementById('scheduleModePollBtn');
  const pollScheduleSection = document.getElementById('pollScheduleSection');
  const selectedDatesBadge = document.getElementById('selectedDatesBadge');
  const calPrevMonthBtn = document.getElementById('calPrevMonthBtn');
  const calNextMonthBtn = document.getElementById('calNextMonthBtn');
  const calCurrentMonthLabel = document.getElementById('calCurrentMonthLabel');
  const calDaysGrid = document.getElementById('calDaysGrid');
  const pollTimeStart = document.getElementById('pollTimeStart');
  const pollTimeEnd = document.getElementById('pollTimeEnd');
  const slotInterval60Btn = document.getElementById('slotInterval60Btn');
  const slotInterval30Btn = document.getElementById('slotInterval30Btn');

  let isSchedulePollMode = false;
  let selectedCandidateDates = new Set();
  let calViewYear = new Date().getFullYear();
  let calViewMonth = new Date().getMonth(); // 0 ~ 11
  let pollSlotIntervalMinutes = 60;

  // 시간대 옵션 채우기 (시간 단위에 따라 60분 / 30분 간격 동적 갱신)
  function populatePollTimeOptions(intervalMinutes = pollSlotIntervalMinutes) {
    if (!pollTimeStart || !pollTimeEnd) return;

    const curStart = pollTimeStart.value || '11:00';
    const curEnd = pollTimeEnd.value || '23:00';

    pollTimeStart.innerHTML = '';
    pollTimeEnd.innerHTML = '';

    const step = intervalMinutes === 30 ? 30 : 60;

    for (let m = 0; m <= 24 * 60; m += step) {
      const h = Math.floor(m / 60);
      const min = m % 60;
      const hStr = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      const ampm = h < 12 ? '오전' : (h === 24 ? '자정' : '오후');
      const displayH = h % 12 === 0 ? 12 : h % 12;
      const displayMin = min > 0 ? ` ${min}분` : '';
      const label = `${hStr} (${ampm} ${displayH}시${displayMin})`;

      // 시작 시간 (24:00는 시작 불가하므로 제외)
      if (m < 24 * 60) {
        const opt1 = document.createElement('option');
        opt1.value = hStr;
        opt1.textContent = label;
        pollTimeStart.appendChild(opt1);
      }

      // 종료 시간 (00:00는 종료 불가하므로 제외)
      if (m > 0) {
        const opt2 = document.createElement('option');
        opt2.value = hStr;
        opt2.textContent = label;
        pollTimeEnd.appendChild(opt2);
      }
    }

    // 기존 선택값 복원 (새 옵션 목록에 존재하면 그대로 선택, 없으면 기본값)
    if ([...pollTimeStart.options].some(o => o.value === curStart)) {
      pollTimeStart.value = curStart;
    } else {
      pollTimeStart.value = '11:00';
    }

    if ([...pollTimeEnd.options].some(o => o.value === curEnd)) {
      pollTimeEnd.value = curEnd;
    } else {
      pollTimeEnd.value = '23:00';
    }
  }

  // 초기 시간대 옵션 채우기 (기본 60분)
  populatePollTimeOptions(pollSlotIntervalMinutes);

  // 모드 전환
  if (scheduleModeFixedBtn && scheduleModePollBtn && pollScheduleSection && pickerTimeWrapper) {
    scheduleModeFixedBtn.addEventListener('click', () => {
      isSchedulePollMode = false;
      scheduleModeFixedBtn.style.background = '#FFFFFF';
      scheduleModeFixedBtn.style.color = '#4F46E5';
      scheduleModeFixedBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';
      scheduleModePollBtn.style.background = 'transparent';
      scheduleModePollBtn.style.color = '#64748B';
      scheduleModePollBtn.style.boxShadow = 'none';

      pickerTimeWrapper.style.display = 'block';
      pollScheduleSection.style.display = 'none';
    });

    scheduleModePollBtn.addEventListener('click', () => {
      isSchedulePollMode = true;
      scheduleModePollBtn.style.background = '#FFFFFF';
      scheduleModePollBtn.style.color = '#4F46E5';
      scheduleModePollBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';
      scheduleModeFixedBtn.style.background = 'transparent';
      scheduleModeFixedBtn.style.color = '#64748B';
      scheduleModeFixedBtn.style.boxShadow = 'none';

      pickerTimeWrapper.style.display = 'none';
      if (directTimeWrapper) directTimeWrapper.style.display = 'none';
      pollScheduleSection.style.display = 'block';

      renderMiniCalendar();
    });
  }

  // 슬롯 단위 토글 (1시간 vs 30분)
  const slotIntervalHint = document.getElementById('slotIntervalHint');
  if (slotInterval60Btn && slotInterval30Btn) {
    slotInterval60Btn.addEventListener('click', () => {
      pollSlotIntervalMinutes = 60;
      slotInterval60Btn.style.borderColor = '#4F46E5';
      slotInterval60Btn.style.background = '#EEF2FF';
      slotInterval60Btn.style.color = '#4F46E5';
      slotInterval30Btn.style.borderColor = '#E2E8F0';
      slotInterval30Btn.style.background = '#FFFFFF';
      slotInterval30Btn.style.color = '#64748B';
      if (slotIntervalHint) slotIntervalHint.style.display = 'none';
      populatePollTimeOptions(60);
    });

    slotInterval30Btn.addEventListener('click', () => {
      pollSlotIntervalMinutes = 30;
      slotInterval30Btn.style.borderColor = '#4F46E5';
      slotInterval30Btn.style.background = '#EEF2FF';
      slotInterval30Btn.style.color = '#4F46E5';
      slotInterval60Btn.style.borderColor = '#E2E8F0';
      slotInterval60Btn.style.background = '#FFFFFF';
      slotInterval60Btn.style.color = '#64748B';
      if (slotIntervalHint) slotIntervalHint.style.display = 'block';
      populatePollTimeOptions(30);
    });
  }

  // 미니 달력 렌더링 함수
  function renderMiniCalendar() {
    if (!calDaysGrid || !calCurrentMonthLabel) return;

    calCurrentMonthLabel.textContent = `${calViewYear}년 ${calViewMonth + 1}월`;
    calDaysGrid.innerHTML = '';

    const firstDay = new Date(calViewYear, calViewMonth, 1).getDay(); // 0(Sun) ~ 6(Sat)
    const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 이전 달 빈칸
    for (let i = 0; i < firstDay; i++) {
      const emptyDiv = document.createElement('div');
      emptyDiv.style.height = '32px';
      calDaysGrid.appendChild(emptyDiv);
    }

    // 날짜 버튼들
    for (let day = 1; day <= daysInMonth; day++) {
      const thisDate = new Date(calViewYear, calViewMonth, day);
      const isPast = thisDate < today;
      const dateStr = `${calViewYear}-${String(calViewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isSelected = selectedCandidateDates.has(dateStr);
      const dayOfWeek = thisDate.getDay();

      const dayBtn = document.createElement('button');
      dayBtn.type = 'button';
      dayBtn.textContent = day;
      dayBtn.style.height = '32px';
      dayBtn.style.fontSize = '0.8rem';
      dayBtn.style.fontWeight = isSelected ? '800' : '600';
      dayBtn.style.border = isSelected ? '1.5px solid #4F46E5' : '1px solid transparent';
      dayBtn.style.borderRadius = '8px';
      dayBtn.style.transition = 'all 0.15s ease';

      if (isPast) {
        dayBtn.style.color = '#CBD5E1';
        dayBtn.style.background = 'transparent';
        dayBtn.style.cursor = 'not-allowed';
      } else if (isSelected) {
        dayBtn.style.background = '#4F46E5';
        dayBtn.style.color = '#FFFFFF';
        dayBtn.style.cursor = 'pointer';
        dayBtn.style.boxShadow = '0 2px 4px rgba(79, 70, 229, 0.3)';
      } else {
        dayBtn.style.background = '#F8FAFC';
        dayBtn.style.color = dayOfWeek === 0 ? '#EF4444' : (dayOfWeek === 6 ? '#3B82F6' : '#1E293B');
        dayBtn.style.cursor = 'pointer';
      }

      if (!isPast) {
        dayBtn.addEventListener('click', () => {
          if (selectedCandidateDates.has(dateStr)) {
            selectedCandidateDates.delete(dateStr);
          } else {
            if (selectedCandidateDates.size >= 14) {
              if (typeof showToast === 'function') showToast('후보 날짜는 최대 14일까지 선택할 수 있습니다.');
              return;
            }
            selectedCandidateDates.add(dateStr);
          }
          if (selectedDatesBadge) {
            selectedDatesBadge.textContent = `${selectedCandidateDates.size}일 선택됨`;
          }
          renderMiniCalendar();
        });
      }

      calDaysGrid.appendChild(dayBtn);
    }
  }

  // 달력 이전/다음 월
  if (calPrevMonthBtn && calNextMonthBtn) {
    calPrevMonthBtn.addEventListener('click', () => {
      const now = new Date();
      const currentMonthIndex = now.getFullYear() * 12 + now.getMonth();
      const viewMonthIndex = calViewYear * 12 + (calViewMonth - 1);
      if (viewMonthIndex < currentMonthIndex) return; // 과거 월 이동 금지
      calViewMonth--;
      if (calViewMonth < 0) {
        calViewMonth = 11;
        calViewYear--;
      }
      renderMiniCalendar();
    });

    calNextMonthBtn.addEventListener('click', () => {
      calViewMonth++;
      if (calViewMonth > 11) {
        calViewMonth = 0;
        calViewYear++;
      }
      renderMiniCalendar();
    });
  }

  // ==========================================
  // 최근 모임 목록 관리 (서버 DB + 로컬스토리지 영구 연동)
  // ==========================================
  let currentRecentFilter = 'all';
  let currentRecentSort = 'newest';
  const recentSortSelect = document.getElementById('recentSortSelect');
  const recentFilteredCount = document.getElementById('recentFilteredCount');
  let pendingDeleteTarget = null; // { id, name, role, hostToken }

  const deleteRecentMeetingModal = document.getElementById('deleteRecentMeetingModal');
  const delModalRoleBadge = document.getElementById('delModalRoleBadge');
  const delModalMeetingTitle = document.getElementById('delModalMeetingTitle');
  const delModalWarningBox = document.getElementById('delModalWarningBox');
  const confirmDelModalBtn = document.getElementById('confirmDelModalBtn');
  const cancelDelModalBtn = document.getElementById('cancelDelModalBtn');
  const closeDelModalBtn = document.getElementById('closeDelModalBtn');

  function openDeleteRecentModal(target) {
    pendingDeleteTarget = target;
    if (!deleteRecentMeetingModal) return;

    if (delModalMeetingTitle) {
      delModalMeetingTitle.textContent = `"${target.name}"`;
    }

    if (target.role === 'host') {
      if (delModalRoleBadge) {
        delModalRoleBadge.textContent = '주최자 권한';
        delModalRoleBadge.style.background = '#FEF3C7';
        delModalRoleBadge.style.color = '#B45309';
        delModalRoleBadge.style.border = '1px solid #FCD34D';
      }
      if (delModalWarningBox) {
        delModalWarningBox.style.background = '#FEF2F2';
        delModalWarningBox.style.border = '1px solid #FCA5A5';
        delModalWarningBox.style.color = '#991B1B';
        delModalWarningBox.innerHTML = `
          <div style="font-weight: 700; margin-bottom: 4px;">모임 영구 삭제 주의</div>
          <div>모임 주최자 권한으로 모임방을 완전히 삭제합니다.<br>
          등록된 후보 장소, 투표 내역, 확정 시간표 등 <strong>모든 데이터가 영구 삭제</strong>되며, 참여자들도 더 이상 접속할 수 없습니다.</div>
        `;
      }
      if (confirmDelModalBtn) {
        confirmDelModalBtn.textContent = '🗑️ 모임 영구 삭제';
        confirmDelModalBtn.className = 'btn btn-danger';
        confirmDelModalBtn.style.background = '#DC2626';
        confirmDelModalBtn.style.borderColor = '#DC2626';
        confirmDelModalBtn.style.color = '#FFFFFF';
      }
    } else {
      if (delModalRoleBadge) {
        delModalRoleBadge.textContent = '참여자';
        delModalRoleBadge.style.background = '#EDE9FE';
        delModalRoleBadge.style.color = '#6D28D9';
        delModalRoleBadge.style.border = '1px solid #DDD6FE';
      }
      if (delModalWarningBox) {
        delModalWarningBox.style.background = '#F3F4F6';
        delModalWarningBox.style.border = '1px solid #E5E7EB';
        delModalWarningBox.style.color = '#374151';
        delModalWarningBox.innerHTML = `
          <div style="font-weight: 700; margin-bottom: 4px;">ℹ️ 참여 모임 목록 삭제 안내</div>
          <div>나의 계정 및 기기의 '나의 모임' 목록에서 이 모임이 제외됩니다.<br>
          <strong>모임방 자체는 유지되며</strong>, 공유받은 링크가 있으면 언제든 다시 참여하실 수 있습니다.</div>
        `;
      }
      if (confirmDelModalBtn) {
        confirmDelModalBtn.textContent = '🗑️ 목록에서 삭제';
        confirmDelModalBtn.className = 'btn btn-outline';
        confirmDelModalBtn.style.background = '#4B5563';
        confirmDelModalBtn.style.borderColor = '#4B5563';
        confirmDelModalBtn.style.color = '#FFFFFF';
      }
    }

    deleteRecentMeetingModal.style.display = 'flex';
  }

  function closeDeleteRecentModal() {
    pendingDeleteTarget = null;
    if (deleteRecentMeetingModal) deleteRecentMeetingModal.style.display = 'none';
  }

  if (cancelDelModalBtn) cancelDelModalBtn.addEventListener('click', closeDeleteRecentModal);
  if (closeDelModalBtn) closeDelModalBtn.addEventListener('click', closeDeleteRecentModal);
  if (deleteRecentMeetingModal) {
    deleteRecentMeetingModal.addEventListener('click', (e) => {
      if (e.target === deleteRecentMeetingModal) closeDeleteRecentModal();
    });
  }

  if (confirmDelModalBtn) {
    confirmDelModalBtn.addEventListener('click', async () => {
      if (!pendingDeleteTarget) return;
      const { id, role, hostToken } = pendingDeleteTarget;

      if (role === 'host') {
        confirmDelModalBtn.disabled = true;
        confirmDelModalBtn.textContent = '삭제 처리 중...';
        try {
          const token = hostToken || localStorage.getItem(`host_token_${id}`) || '';
          const res = await fetch(`/api/meetings/${id}`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'X-Host-Token': token
            },
            body: JSON.stringify({ host_token: token })
          });
          let data = {};
          try {
            data = await res.json();
          } catch (jsonErr) {}

          // 성공했거나 이미 서버에 없는 모임(404)이더라도 로컬 목록에서 무조건 깨끗하게 제거
          localStorage.removeItem(`host_token_${id}`);
          removeRecentMeeting(id);

          if (res.ok && data.success) {
            showToast('모임이 영구적으로 삭제되었습니다.');
          } else {
            showToast(data.message || '목록에서 삭제되었습니다.');
          }
        } catch (e) {
          // 네트워크 에러 시에도 사용자가 삭제를 원했으므로 로컬 목록에서 우선 제거
          localStorage.removeItem(`host_token_${id}`);
          removeRecentMeeting(id);
          showToast('목록에서 삭제되었습니다.');
        } finally {
          confirmDelModalBtn.disabled = false;
          closeDeleteRecentModal();
          renderRecentMeetings();
        }
      } else {
        if (currentUser) {
          try {
            await fetch(`/api/meetings/${id}/members/${currentUser.id}/reject`, { method: 'POST' });
          } catch (e) {}
        }
        removeRecentMeeting(id);
        showToast('참여 모임 목록에서 삭제되었습니다.');
        closeDeleteRecentModal();
        renderRecentMeetings();
      }
    });
  }

  function removeRecentMeeting(id) {
    try {
      const stored = localStorage.getItem('allmeet_recent_meetings');
      if (stored) {
        let list = JSON.parse(stored);
        list = list.filter(m => m.id !== id);
        localStorage.setItem('allmeet_recent_meetings', JSON.stringify(list));
      }
    } catch (e) {}
  }

  // ==========================================
  // 📁 나의 모임 그룹화 (Custom Groups) 시스템
  // ==========================================
  let userCustomGroups = ['동아리', '스터디', '친구', '업무'];
  let userPinnedGroups = []; // 상단 고정된 그룹 목록
  let meetingGroupMap = {}; // { meetingId: groupName }
  let currentRecentGroupFilter = 'all'; // 'all' | 'unassigned' | groupName

  const recentGroupSection = document.getElementById('recentGroupSection');
  const recentGroupChips = document.getElementById('recentGroupChips');
  const groupChipContextMenu = document.getElementById('groupChipContextMenu');
  const groupCtxTitle = document.getElementById('groupCtxTitle');
  const groupCtxPinBtn = document.getElementById('groupCtxPinBtn');
  const groupCtxPinIcon = document.getElementById('groupCtxPinIcon');
  const groupCtxPinText = document.getElementById('groupCtxPinText');
  const groupCtxRenameBtn = document.getElementById('groupCtxRenameBtn');
  const groupCtxDeleteBtn = document.getElementById('groupCtxDeleteBtn');
  let currentContextGroup = null;

  const openManageGroupsBtn = document.getElementById('openManageGroupsBtn');
  const manageGroupsModal = document.getElementById('manageGroupsModal');
  const closeManageGroupsModalBtn = document.getElementById('closeManageGroupsModalBtn');
  const doneManageGroupsBtn = document.getElementById('doneManageGroupsBtn');
  const newGroupNameInput = document.getElementById('newGroupNameInput');
  const addNewGroupBtn = document.getElementById('addNewGroupBtn');
  const customGroupsList = document.getElementById('customGroupsList');
  const customGroupCount = document.getElementById('customGroupCount');

  async function loadUserGroupsData() {
    if (!currentUser || !currentUser.id) {
      // 비로그인 시 로컬스토리지 폴백
      try {
        const savedG = localStorage.getItem('allmeet_local_groups');
        if (savedG) userCustomGroups = JSON.parse(savedG);
        const savedP = localStorage.getItem('allmeet_local_pinned_groups');
        if (savedP) userPinnedGroups = JSON.parse(savedP);
        const savedM = localStorage.getItem('allmeet_local_meeting_groups');
        if (savedM) meetingGroupMap = JSON.parse(savedM);
      } catch (e) {}
      return;
    }

    try {
      const res = await fetch(`/api/users/${currentUser.id}/groups`);
      const data = await res.json();
      if (res.ok && data.success) {
        if (Array.isArray(data.groups) && data.groups.length > 0) {
          userCustomGroups = data.groups;
        }
        if (Array.isArray(data.pinned_groups)) {
          userPinnedGroups = data.pinned_groups;
        }
        if (data.meeting_groups && typeof data.meeting_groups === 'object') {
          meetingGroupMap = data.meeting_groups;
        }
        localStorage.setItem(`allmeet_user_groups_${currentUser.id}`, JSON.stringify(userCustomGroups));
        localStorage.setItem(`allmeet_pinned_groups_${currentUser.id}`, JSON.stringify(userPinnedGroups));
        localStorage.setItem(`allmeet_meeting_groups_${currentUser.id}`, JSON.stringify(meetingGroupMap));
      }
    } catch (e) {
      // 오프라인/에러 시 캐시 사용
      try {
        const cachedG = localStorage.getItem(`allmeet_user_groups_${currentUser.id}`);
        if (cachedG) userCustomGroups = JSON.parse(cachedG);
        const cachedP = localStorage.getItem(`allmeet_pinned_groups_${currentUser.id}`);
        if (cachedP) userPinnedGroups = JSON.parse(cachedP);
        const cachedM = localStorage.getItem(`allmeet_meeting_groups_${currentUser.id}`);
        if (cachedM) meetingGroupMap = JSON.parse(cachedM);
      } catch (err) {}
    }
  }

  async function manageUserGroupApi(action, payload) {
    if (!currentUser || !currentUser.id) {
      // 비로그인 로컬 처리
      if (action === 'add') {
        const g = (payload.group_name || '').trim();
        if (!g) return false;
        if (!userCustomGroups.includes(g)) userCustomGroups.push(g);
      } else if (action === 'rename') {
        const idx = userCustomGroups.indexOf(payload.old_name);
        if (idx !== -1) userCustomGroups[idx] = payload.new_name;
        userPinnedGroups = userPinnedGroups.map(x => x === payload.old_name ? payload.new_name : x);
        Object.keys(meetingGroupMap).forEach(mId => {
          if (meetingGroupMap[mId] === payload.old_name) meetingGroupMap[mId] = payload.new_name;
        });
      } else if (action === 'delete') {
        userCustomGroups = userCustomGroups.filter(g => g !== payload.group_name);
        userPinnedGroups = userPinnedGroups.filter(g => g !== payload.group_name);
        Object.keys(meetingGroupMap).forEach(mId => {
          if (meetingGroupMap[mId] === payload.group_name) delete meetingGroupMap[mId];
        });
      } else if (action === 'toggle_pin') {
        const g = (payload.group_name || '').trim();
        if (userPinnedGroups.includes(g)) {
          userPinnedGroups = userPinnedGroups.filter(x => x !== g);
          showToast(`📌 '${g}' 그룹 고정이 해제되었습니다.`);
        } else {
          userPinnedGroups.push(g);
          showToast(`📌 '${g}' 그룹이 상단에 고정되었습니다.`);
        }
      }
      localStorage.setItem('allmeet_local_groups', JSON.stringify(userCustomGroups));
      localStorage.setItem('allmeet_local_pinned_groups', JSON.stringify(userPinnedGroups));
      localStorage.setItem('allmeet_local_meeting_groups', JSON.stringify(meetingGroupMap));
      renderCustomGroupsList();
      renderRecentMeetings();
      return true;
    }

    try {
      const res = await fetch(`/api/users/${currentUser.id}/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        userCustomGroups = data.groups || userCustomGroups;
        userPinnedGroups = data.pinned_groups || userPinnedGroups;
        meetingGroupMap = data.meeting_groups || meetingGroupMap;

        if (action === 'toggle_pin') {
          const g = payload.group_name;
          const isNowPinned = userPinnedGroups.includes(g);
          showToast(isNowPinned ? `📌 '${g}' 그룹이 상단에 고정되었습니다.` : `📌 '${g}' 그룹 고정이 해제되었습니다.`);
        }

        renderCustomGroupsList();
        renderRecentMeetings();
        return true;
      } else {
        showToast(data.message || '그룹 작업에 실패했습니다.');
        return false;
      }
    } catch (e) {
      showToast('네트워크 오류가 발생했습니다.');
      return false;
    }
  }

  async function setMeetingGroupApi(meetingId, groupName) {
    groupName = (groupName || '').trim();
    if (meetingGroupMap[meetingId] === groupName) return;

    if (!currentUser || !currentUser.id) {
      if (!groupName) delete meetingGroupMap[meetingId];
      else meetingGroupMap[meetingId] = groupName;
      localStorage.setItem('allmeet_local_meeting_groups', JSON.stringify(meetingGroupMap));
      showToast(groupName ? `📁 '${groupName}' 그룹으로 지정되었습니다.` : '그룹 지정이 해제되었습니다.');
      renderRecentMeetings();
      return;
    }

    try {
      const res = await fetch(`/api/users/${currentUser.id}/meeting_group`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meeting_id: meetingId, group_name: groupName })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        meetingGroupMap = data.meeting_groups || meetingGroupMap;
        showToast(groupName ? `📁 '${groupName}' 그룹으로 지정되었습니다.` : '그룹 지정이 해제되었습니다.');
        renderRecentMeetings();
      } else {
        showToast(data.message || '그룹 설정에 실패했습니다.');
      }
    } catch (e) {
      showToast('네트워크 오류가 발생했습니다.');
    }
  }

  function openManageGroupsModal() {
    if (!manageGroupsModal) return;
    manageGroupsModal.style.display = 'flex';
    renderCustomGroupsList();
    if (newGroupNameInput) {
      newGroupNameInput.value = '';
      setTimeout(() => newGroupNameInput.focus(), 100);
    }
  }

  function closeManageGroupsModal() {
    if (manageGroupsModal) manageGroupsModal.style.display = 'none';
  }

  function renderCustomGroupsList(allMeetings = []) {
    if (!customGroupsList) return;
    if (customGroupCount) customGroupCount.textContent = userCustomGroups.length;

    if (userCustomGroups.length === 0) {
      customGroupsList.innerHTML = `
        <div style="text-align: center; padding: 18px 10px; color: #94A3B8; font-size: 0.82rem; background: #F8FAFC; border-radius: 8px;">
          등록된 그룹이 없습니다. 위에서 새 그룹을 추가해보세요!
        </div>
      `;
      return;
    }

    const sortedGroups = [...userCustomGroups].sort((a, b) => {
      const aPin = userPinnedGroups.includes(a);
      const bPin = userPinnedGroups.includes(b);
      if (aPin && !bPin) return -1;
      if (!aPin && bPin) return 1;
      return 0;
    });

    customGroupsList.innerHTML = '';
    sortedGroups.forEach(g => {
      // 해당 그룹에 속한 모임 개수 계산
      const count = Object.values(meetingGroupMap).filter(val => val === g).length;
      const isPinned = userPinnedGroups.includes(g);

      const row = document.createElement('div');
      row.style.cssText = `display: flex; justify-content: space-between; align-items: center; padding: 7px 11px; background: ${isPinned ? '#FFFDF5' : '#FFFFFF'}; border: 1px solid ${isPinned ? '#FDE68A' : '#E2E8F0'}; border-radius: 8px; font-size: 0.82rem; gap: 8px;`;
      row.innerHTML = `
        <div style="display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1;">
          <span style="font-size: 0.88rem; flex-shrink: 0;">${isPinned ? '📌' : '📁'}</span>
          <span class="group-name-label" title="${escapeHtml(g)}" style="font-weight: 700; color: #1E293B; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; flex: 1; min-width: 0;">${escapeHtml(g)}</span>
          ${isPinned ? `<span style="font-size: 0.65rem; color: #B45309; background: #FEF3C7; border: 1px solid #FDE68A; padding: 1px 4px; border-radius: 4px; font-weight: 700; white-space: nowrap; flex-shrink: 0;">고정됨</span>` : ''}
          <span style="font-size: 0.7rem; color: #64748B; background: #F1F5F9; padding: 1px 6px; border-radius: 10px; white-space: nowrap; flex-shrink: 0; display: inline-block;">${count}개 모임</span>
        </div>
        <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
          <button type="button" class="btn-toggle-pin-group" data-group="${escapeHtml(g)}" style="height: 26px; min-height: 26px; width: auto; background: ${isPinned ? '#FEF3C7' : '#FFFFFF'}; border: 1px solid ${isPinned ? '#F59E0B' : '#CBD5E1'}; color: ${isPinned ? '#B45309' : '#475569'}; padding: 0 7px; border-radius: 5px; font-size: 0.72rem; cursor: pointer; font-weight: 600; display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;" title="${isPinned ? '그룹 상단 고정 해제' : '그룹 상단 고정'}">
            📌 ${isPinned ? '고정 해제' : '상단 고정'}
          </button>
          <button type="button" class="btn-rename-group" data-group="${escapeHtml(g)}" style="height: 26px; min-height: 26px; width: auto; background: #FFFFFF; border: 1px solid #CBD5E1; color: #475569; padding: 0 7px; border-radius: 5px; font-size: 0.72rem; cursor: pointer; font-weight: 600; display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;" title="그룹 이름 수정">
            ✏️ 수정
          </button>
          <button type="button" class="btn-delete-group" data-group="${escapeHtml(g)}" style="height: 26px; min-height: 26px; width: auto; background: #FFFFFF; border: 1px solid #FECACA; color: #EF4444; padding: 0 6px; border-radius: 5px; font-size: 0.72rem; cursor: pointer; font-weight: 600; display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;" title="그룹 삭제">
            🗑️
          </button>
        </div>
      `;
      customGroupsList.appendChild(row);
    });

    // 상단 고정 토글 버튼 이벤트
    customGroupsList.querySelectorAll('.btn-toggle-pin-group').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = btn.getAttribute('data-group');
        manageUserGroupApi('toggle_pin', { group_name: g });
      });
    });

    // 수정 버튼 이벤트
    customGroupsList.querySelectorAll('.btn-rename-group').forEach(btn => {
      btn.addEventListener('click', () => {
        const oldName = btn.getAttribute('data-group');
        const newName = prompt(`'${oldName}' 그룹의 새 이름을 입력하세요:`, oldName);
        if (newName && newName.trim() && newName.trim() !== oldName) {
          manageUserGroupApi('rename', { old_name: oldName, new_name: newName.trim() });
        }
      });
    });

    // 삭제 버튼 이벤트
    customGroupsList.querySelectorAll('.btn-delete-group').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = btn.getAttribute('data-group');
        if (confirm(`'${g}' 그룹을 삭제하시겠습니까?\n해당 그룹에 속한 모임들은 '미분류'로 자동 변경됩니다.`)) {
          if (currentRecentGroupFilter === g) currentRecentGroupFilter = 'all';
          manageUserGroupApi('delete', { group_name: g });
        }
      });
    });

    // 긴 그룹명 터치/클릭 시 전체 이름 토글 표시 (모바일 대응)
    customGroupsList.querySelectorAll('.group-name-label').forEach(label => {
      label.addEventListener('click', (e) => {
        e.stopPropagation();
        const isExpanded = label.getAttribute('data-expanded') === 'true';
        if (isExpanded) {
          label.setAttribute('data-expanded', 'false');
          label.style.whiteSpace = 'nowrap';
          label.style.overflow = 'hidden';
          label.style.textOverflow = 'ellipsis';
          label.style.wordBreak = 'normal';
        } else {
          label.setAttribute('data-expanded', 'true');
          label.style.whiteSpace = 'normal';
          label.style.overflow = 'visible';
          label.style.textOverflow = 'clip';
          label.style.wordBreak = 'break-word';
        }
      });
    });
  }

  // 그룹 관리 모달 및 퀵 고정 버튼 바인딩
  const toggleCurrentGroupPinBtn = document.getElementById('toggleCurrentGroupPinBtn');
  if (toggleCurrentGroupPinBtn) {
    toggleCurrentGroupPinBtn.addEventListener('click', () => {
      if (userCustomGroups.includes(currentRecentGroupFilter)) {
        manageUserGroupApi('toggle_pin', { group_name: currentRecentGroupFilter });
      }
    });
  }
  if (openManageGroupsBtn) {
    openManageGroupsBtn.addEventListener('click', openManageGroupsModal);
  }
  if (closeManageGroupsModalBtn) {
    closeManageGroupsModalBtn.addEventListener('click', closeManageGroupsModal);
  }
  if (doneManageGroupsBtn) {
    doneManageGroupsBtn.addEventListener('click', closeManageGroupsModal);
  }
  if (addNewGroupBtn && newGroupNameInput) {
    const handleAdd = () => {
      const val = newGroupNameInput.value.trim();
      if (!val) {
        showToast('그룹 이름을 입력해주세요.');
        newGroupNameInput.focus();
        return;
      }
      if (userCustomGroups.includes(val)) {
        showToast('이미 존재하는 그룹 이름입니다.');
        newGroupNameInput.focus();
        return;
      }
      manageUserGroupApi('add', { group_name: val });
      newGroupNameInput.value = '';
    };
    addNewGroupBtn.addEventListener('click', handleAdd);
    newGroupNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAdd();
      }
    });
  }

  // 그룹 칩 바 렌더링
  function renderGroupChips(allMeetings) {
    if (!recentGroupSection || !recentGroupChips) return;

    // '전체' 탭에서만 모임 그룹 관리/필터 섹션 노출 (주최/참여 탭에서는 숨김)
    if (currentRecentFilter !== 'all' || allMeetings.length === 0) {
      recentGroupSection.style.display = 'none';
      return;
    }
    recentGroupSection.style.display = 'block';

    const totalCount = allMeetings.length;
    const unassignedCount = allMeetings.filter(m => !meetingGroupMap[m.id]).length;

    // 유효하지 않은 그룹 필터 초기화
    if (currentRecentGroupFilter !== 'all' && currentRecentGroupFilter !== 'unassigned' && !userCustomGroups.includes(currentRecentGroupFilter)) {
      currentRecentGroupFilter = 'all';
    }

    recentGroupChips.innerHTML = '';

    // 1. [전체] 칩
    const allChip = createGroupChip('전체', 'all', totalCount, currentRecentGroupFilter === 'all', false);
    recentGroupChips.appendChild(allChip);

    // 2. 각 커스텀 그룹 칩 (고정된 그룹 우선 정렬)
    const sortedGroups = [...userCustomGroups].sort((a, b) => {
      const aPin = userPinnedGroups.includes(a);
      const bPin = userPinnedGroups.includes(b);
      if (aPin && !bPin) return -1;
      if (!aPin && bPin) return 1;
      return 0;
    });

    sortedGroups.forEach(g => {
      const cnt = allMeetings.filter(m => meetingGroupMap[m.id] === g).length;
      const isPinned = userPinnedGroups.includes(g);
      const chip = createGroupChip(g, g, cnt, currentRecentGroupFilter === g, isPinned);
      recentGroupChips.appendChild(chip);
    });

    // 3. [미분류] 칩 (미분류 모임이 있거나 현재 선택된 경우)
    if (unassignedCount > 0 || currentRecentGroupFilter === 'unassigned') {
      const unassignedChip = createGroupChip('미분류', 'unassigned', unassignedCount, currentRecentGroupFilter === 'unassigned', false);
      recentGroupChips.appendChild(unassignedChip);
    }
  }

  // 그룹 칩 우클릭 / 롱프레스 컨텍스트 메뉴 팝업 열기/닫기
  function openGroupContextMenu(pos, groupName) {
    if (!groupChipContextMenu || !groupName) return;
    currentContextGroup = groupName;
    if (groupCtxTitle) groupCtxTitle.textContent = `📁 ${groupName}`;
    const isPinned = userPinnedGroups.includes(groupName);
    if (groupCtxPinText) groupCtxPinText.textContent = isPinned ? '상단 고정 해제' : '상단 고정';
    if (groupCtxPinIcon) groupCtxPinIcon.textContent = isPinned ? '📌' : '📌';

    groupChipContextMenu.style.display = 'block';
    const menuWidth = 150;
    const menuHeight = 140;
    let x = pos.clientX || (pos.touches && pos.touches[0] ? pos.touches[0].clientX : 0) || 0;
    let y = pos.clientY || (pos.touches && pos.touches[0] ? pos.touches[0].clientY : 0) || 0;
    if (x + menuWidth > window.innerWidth - 10) x = Math.max(10, window.innerWidth - menuWidth - 10);
    if (y + menuHeight > window.innerHeight - 10) y = Math.max(10, window.innerHeight - menuHeight - 10);
    groupChipContextMenu.style.left = `${x}px`;
    groupChipContextMenu.style.top = `${y}px`;
  }

  function closeGroupContextMenu() {
    if (groupChipContextMenu) groupChipContextMenu.style.display = 'none';
    currentContextGroup = null;
  }

  if (groupCtxPinBtn) {
    groupCtxPinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const g = currentContextGroup;
      closeGroupContextMenu();
      if (g) manageUserGroupApi('toggle_pin', { group_name: g });
    });
  }

  if (groupCtxRenameBtn) {
    groupCtxRenameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const g = currentContextGroup;
      closeGroupContextMenu();
      if (!g) return;
      const newName = prompt(`'${g}' 그룹의 새 이름을 입력하세요:`, g);
      if (newName === null) return;
      const trimmed = newName.trim();
      if (!trimmed || trimmed === g) return;
      if (userCustomGroups.includes(trimmed)) {
        showToast('이미 존재하는 그룹 이름입니다.');
        return;
      }
      manageUserGroupApi('rename', { old_name: g, new_name: trimmed });
    });
  }

  if (groupCtxDeleteBtn) {
    groupCtxDeleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const g = currentContextGroup;
      closeGroupContextMenu();
      if (!g) return;
      if (!confirm(`'${g}' 그룹을 삭제하시겠습니까?\n(그룹에 속한 모임은 삭제되지 않고 미분류로 변경됩니다.)`)) return;
      if (currentRecentGroupFilter === g) currentRecentGroupFilter = 'all';
      manageUserGroupApi('delete', { group_name: g });
    });
  }

  document.addEventListener('click', (e) => {
    if (groupChipContextMenu && groupChipContextMenu.style.display !== 'none') {
      if (!groupChipContextMenu.contains(e.target)) {
        closeGroupContextMenu();
      }
    }
  });

  window.addEventListener('scroll', closeGroupContextMenu, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeGroupContextMenu();
  });

  function createGroupChip(label, value, count, isActive, isPinned = false) {
    const chip = document.createElement('button');
    chip.type = 'button';
    
    let bg = isActive ? '#4F46E5' : (isPinned ? '#FFFDF5' : '#FFFFFF');
    let color = isActive ? '#FFFFFF' : (isPinned ? '#92400E' : '#334155');
    let border = isActive ? '1px solid #4F46E5' : (isPinned ? '1px solid #FCD34D' : '1px solid #E2E8F0');
    let shadow = isActive ? '0 2px 6px rgba(79, 70, 229, 0.25)' : (isPinned ? '0 1px 3px rgba(245, 158, 11, 0.15)' : 'none');

    chip.style.cssText = `padding: 4px 10px; border-radius: 16px; font-size: 0.76rem; cursor: pointer; white-space: nowrap; transition: all 0.15s ease; display: inline-flex; align-items: center; gap: 4px; font-weight: ${isActive || isPinned ? '800' : '600'}; background: ${bg}; color: ${color}; border: ${border}; box-shadow: ${shadow}; user-select: none; -webkit-user-select: none;`;

    const pinBadge = isPinned ? `<span title="상단 고정된 그룹" style="font-size: 0.72rem; margin-right: -1px;">📌</span>` : '';

    chip.innerHTML = `
      ${pinBadge}
      <span>${escapeHtml(label)}</span>
      <span style="font-size: 0.7rem; font-weight: 700; background: ${isActive ? 'rgba(255,255,255,0.25)' : (isPinned ? '#FEF3C7' : '#F1F5F9')}; color: ${isActive ? '#FFFFFF' : (isPinned ? '#B45309' : '#64748B')}; padding: 1px 6px; border-radius: 10px;">${count}</span>
    `;

    // 커스텀 그룹에만 우클릭 / 롱프레스 팝업(고정, 이름변경, 삭제) 바인딩
    if (value !== 'all' && value !== 'unassigned') {
      let longPressTimer = null;
      let isLongPress = false;
      let startX = 0;
      let startY = 0;

      // 마우스 우클릭
      chip.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openGroupContextMenu(e, value);
      });

      // 모바일 터치 길게 누르기 (롱프레스 ~450ms)
      chip.addEventListener('touchstart', (e) => {
        isLongPress = false;
        if (e.touches && e.touches[0]) {
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        }
        longPressTimer = setTimeout(() => {
          isLongPress = true;
          if (navigator.vibrate) navigator.vibrate(40);
          openGroupContextMenu(e, value);
        }, 450);
      }, { passive: true });

      chip.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches[0]) {
          const dx = Math.abs(e.touches[0].clientX - startX);
          const dy = Math.abs(e.touches[0].clientY - startY);
          if (dx > 8 || dy > 8) {
            clearTimeout(longPressTimer);
          }
        }
      }, { passive: true });

      chip.addEventListener('touchend', () => {
        clearTimeout(longPressTimer);
      });
      chip.addEventListener('touchcancel', () => {
        clearTimeout(longPressTimer);
      });

      // 데스크톱 마우스 길게 누르기 (~500ms)
      chip.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        isLongPress = false;
        longPressTimer = setTimeout(() => {
          isLongPress = true;
          openGroupContextMenu(e, value);
        }, 500);
      });
      chip.addEventListener('mouseup', () => clearTimeout(longPressTimer));
      chip.addEventListener('mouseleave', () => clearTimeout(longPressTimer));

      chip.addEventListener('click', (e) => {
        if (isLongPress) {
          e.preventDefault();
          e.stopPropagation();
          isLongPress = false;
          return;
        }
        currentRecentGroupFilter = value;
        renderRecentMeetings();
      });
    } else {
      chip.addEventListener('click', () => {
        currentRecentGroupFilter = value;
        renderRecentMeetings();
      });
    }

    return chip;
  }

  // 최근 모임 목록 렌더링 (서버 SQLite DB 및 로컬스토리지 하이브리드 지원)
  async function renderRecentMeetings(filter = currentRecentFilter) {
    if (!recentMeetingsCard || !recentMeetingsList) return;
    currentRecentFilter = filter;

    // 그룹 데이터 비동기 로딩
    await loadUserGroupsData();

    let list = [];

    // 1. 카카오 로그인 유저라면 서버 SQLite DB에서 영구 보관된 모임 목록 조회
    if (currentUser && currentUser.id) {
      try {
        const res = await fetch(`/api/users/${currentUser.id}/meetings`);
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.meetings)) {
          list = data.meetings.map(m => {
            const isHost = (m.role === 'host' || m.host_user_id === currentUser.id);
            return {
              id: m.id,
              name: m.title || '모임',
              isHost: isHost,
              role: isHost ? 'host' : 'guest',
              hostToken: m.host_token,
              meetingTime: m.meeting_time,
              password: m.password,
              createdAt: m.created_at,
              placeCount: m.place_count || 0
            };
          });
        }
      } catch (e) {}
    }

    // 2. 로컬스토리지 모임과 DB 모임 병합 (중복 ID 방지)
    const existingIds = new Set(list.map(m => m.id));
    try {
      const stored = localStorage.getItem('allmeet_recent_meetings');
      if (stored) {
        const raw = JSON.parse(stored);
        if (Array.isArray(raw)) {
          raw.forEach(m => {
            if (m && m.id && !existingIds.has(m.id)) {
              existingIds.add(m.id);
              const savedToken = m.hostToken || localStorage.getItem(`host_token_${m.id}`) || null;
              const isHost = Boolean(m.isHost || m.role === 'host' || savedToken);
              list.push({
                ...m,
                isHost,
                role: isHost ? 'host' : 'guest',
                hostToken: savedToken
              });
            }
          });
        }
      }
    } catch (e) {}

    if (myMeetingsCountBadge) {
      myMeetingsCountBadge.textContent = list.length;
    }

    recentMeetingsCard.style.display = 'block';

    const hostCount = list.filter(m => m.isHost).length;
    const guestCount = list.filter(m => !m.isHost).length;

    const recentCountAll = document.getElementById('recentCountAll');
    const recentCountHost = document.getElementById('recentCountHost');
    const recentCountGuest = document.getElementById('recentCountGuest');
    if (recentCountAll) recentCountAll.textContent = list.length;
    if (recentCountHost) recentCountHost.textContent = hostCount;
    if (recentCountGuest) recentCountGuest.textContent = guestCount;

    // 필터 탭 스타일 갱신
    document.querySelectorAll('.recent-filter-btn').forEach(btn => {
      const f = btn.getAttribute('data-filter');
      if (f === filter) {
        btn.style.background = '#4F46E5';
        btn.style.color = '#FFFFFF';
        btn.style.borderColor = '#4F46E5';
        btn.style.fontWeight = '700';
      } else {
        btn.style.background = '#FFFFFF';
        btn.style.color = '#64748B';
        btn.style.borderColor = '#E2E8F0';
        btn.style.fontWeight = '600';
      }
    });

    // 1단계: 역할 필터 (전체 / 주최 / 참여)
    let roleFilteredList = list;
    if (filter === 'host') {
      roleFilteredList = list.filter(m => m.isHost);
    } else if (filter === 'guest') {
      roleFilteredList = list.filter(m => !m.isHost);
    }

    // 그룹 칩 바 렌더링 (역할 필터된 목록 기준)
    renderGroupChips(roleFilteredList);

    // 2단계: 그룹 필터 적용 ('전체' 탭에서만 그룹 필터 적용)
    let filteredList = roleFilteredList;
    if (filter === 'all' && currentRecentGroupFilter !== 'all') {
      if (currentRecentGroupFilter === 'unassigned') {
        filteredList = roleFilteredList.filter(m => !meetingGroupMap[m.id]);
      } else {
        filteredList = roleFilteredList.filter(m => meetingGroupMap[m.id] === currentRecentGroupFilter);
      }
    }

    // 3단계: 정렬 적용 (currentRecentSort)
    filteredList.sort((a, b) => {
      if (currentRecentSort === 'newest') {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      } else if (currentRecentSort === 'oldest') {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeA - timeB;
      } else if (currentRecentSort === 'name_asc') {
        return (a.name || '').localeCompare(b.name || '', 'ko');
      } else if (currentRecentSort === 'name_desc') {
        return (b.name || '').localeCompare(a.name || '', 'ko');
      } else if (currentRecentSort === 'meeting_time') {
        if (!a.meetingTime && !b.meetingTime) return 0;
        if (!a.meetingTime) return 1;
        if (!b.meetingTime) return -1;
        return (a.meetingTime || '').localeCompare(b.meetingTime || '', 'ko');
      }
      return 0;
    });

    if (recentFilteredCount) {
      recentFilteredCount.textContent = filteredList.length;
    }

    if (filteredList.length === 0) {
      if (recentFilteredCount) recentFilteredCount.textContent = 0;
      recentMeetingsCard.style.display = 'block';
      if (currentRecentGroupFilter !== 'all') {
        const groupLabel = currentRecentGroupFilter === 'unassigned' ? '미분류' : currentRecentGroupFilter;
        recentMeetingsList.innerHTML = `
          <div style="background: #F8FAFC; border-radius: 12px; padding: 30px 16px; text-align: center; border: 1px dashed #CBD5E1;">
            <div style="font-size: 2.2rem; margin-bottom: 8px;">📁</div>
            <div style="font-size: 0.88rem; font-weight: 700; color: #64748B;">'${escapeHtml(groupLabel)}' 그룹에 속한 모임이 없습니다.</div>
            <button type="button" id="resetGroupFilterBtn" style="margin-top: 10px; background: #FFFFFF; border: 1px solid #CBD5E1; padding: 5px 12px; font-size: 0.78rem; border-radius: 6px; cursor: pointer; color: #475569; font-weight: 600;">
              전체 모임 보기
            </button>
          </div>
        `;
        const resetBtn = document.getElementById('resetGroupFilterBtn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            currentRecentGroupFilter = 'all';
            renderRecentMeetings();
          });
        }
        return;
      }

      if (filter === 'guest') {
        recentMeetingsList.innerHTML = `
          <div style="background: #F8FAFC; border-radius: 12px; padding: 32px 16px; text-align: center; border: 1px dashed #CBD5E1;">
            <div style="font-size: 2.2rem; margin-bottom: 8px;">🙋</div>
            <div style="font-size: 0.92rem; font-weight: 700; color: #475569; margin-bottom: 4px;">내가 참여한 모임이 없습니다.</div>
            <div style="font-size: 0.78rem; color: #94A3B8; margin-bottom: 14px; line-height: 1.45;">전달받은 초대 링크나 참여 코드로 모임에 참여해보세요.</div>
            <button type="button" id="emptyJoinMeetingBtn" style="background: #059669; color: #FFFFFF; border: none; padding: 8px 16px; border-radius: 8px; font-size: 0.82rem; font-weight: 700; cursor: pointer;">
              초대 코드로 모임 참여하기
            </button>
          </div>
        `;
        const joinBtn = document.getElementById('emptyJoinMeetingBtn');
        if (joinBtn) {
          joinBtn.addEventListener('click', () => {
            showScreen('main', 'guest');
          });
        }
      } else if (filter === 'host') {
        recentMeetingsList.innerHTML = `
          <div style="background: #F8FAFC; border-radius: 12px; padding: 32px 16px; text-align: center; border: 1px dashed #CBD5E1;">
            <div style="font-size: 2.2rem; margin-bottom: 8px;">👑</div>
            <div style="font-size: 0.92rem; font-weight: 700; color: #475569; margin-bottom: 4px;">내가 주최한 모임이 없습니다.</div>
            <div style="font-size: 0.78rem; color: #94A3B8; margin-bottom: 14px; line-height: 1.45;">새로운 모임을 만들어 친구들을 초대해보세요!</div>
            <button type="button" id="emptyCreateMeetingBtn" style="background: #2563EB; color: #FFFFFF; border: none; padding: 8px 16px; border-radius: 8px; font-size: 0.82rem; font-weight: 700; cursor: pointer;">
              + 새 모임 주최하기
            </button>
          </div>
        `;
        const createBtn = document.getElementById('emptyCreateMeetingBtn');
        if (createBtn) {
          createBtn.addEventListener('click', () => {
            showScreen('main', 'host');
          });
        }
      } else if (!currentUser) {
        recentMeetingsList.innerHTML = `
          <div style="background: #FFFDF0; border-radius: 14px; padding: 28px 16px; text-align: center; border: 1.5px dashed #FCD34D; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
            <div style="font-size: 2.2rem; margin-bottom: 8px;">💬</div>
            <div style="font-size: 0.96rem; font-weight: 800; color: #78350F; margin-bottom: 4px;">카카오 로그인이 필요합니다</div>
            <div style="font-size: 0.8rem; color: #92400E; margin-bottom: 16px; line-height: 1.5; word-break: keep-all;">
              카카오 계정으로 로그인하시면 이전에 생성하거나 참여하신 모임 목록이<br>
              어느 기기에서든 안전하게 자동으로 동기화됩니다.
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
              <button type="button" id="myMeetingsKakaoLoginBtn" style="background: #FEE500; color: #191919; border: none; padding: 10px 20px; border-radius: 10px; font-size: 0.86rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#000000"><path d="M12 3C6.477 3 2 6.477 2 10.767c0 2.723 1.776 5.12 4.475 6.488l-.916 3.398c-.08.297.234.542.493.385l4.088-2.483c.614.072 1.242.112 1.86.112 5.523 0 10-3.477 10-7.767S17.523 3 12 3z"/></svg>
                카카오 계정으로 로그인하기
              </button>
              <div style="display: flex; gap: 8px; margin-top: 6px; flex-wrap: wrap; justify-content: center;">
                <button type="button" id="emptyCreateMeetingBtn" style="background: #2563EB; color: #FFFFFF; border: none; padding: 7px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                  + 새 모임 주최하기
                </button>
                <button type="button" id="emptyJoinMeetingBtn" style="background: #FFFFFF; color: #059669; border: 1.5px solid #059669; padding: 7px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                  초대 코드로 참여하기
                </button>
              </div>
            </div>
          </div>
        `;
        const myKakaoBtn = document.getElementById('myMeetingsKakaoLoginBtn');
        if (myKakaoBtn) {
          myKakaoBtn.addEventListener('click', () => {
            startKakaoLogin(myKakaoBtn);
          });
        }
        const createBtn = document.getElementById('emptyCreateMeetingBtn');
        if (createBtn) {
          createBtn.addEventListener('click', () => {
            showScreen('main', 'host');
          });
        }
        const joinBtn = document.getElementById('emptyJoinMeetingBtn');
        if (joinBtn) {
          joinBtn.addEventListener('click', () => {
            showScreen('main', 'guest');
          });
        }
      } else {
        recentMeetingsList.innerHTML = `
          <div style="background: #F8FAFC; border-radius: 12px; padding: 32px 16px; text-align: center; border: 1px dashed #CBD5E1;">
            <div style="font-size: 2.4rem; margin-bottom: 8px;">👥</div>
            <div style="font-size: 0.94rem; font-weight: 800; color: #334155; margin-bottom: 4px;">등록된 모임이 없습니다.</div>
            <div style="font-size: 0.78rem; color: #94A3B8; margin-bottom: 16px; line-height: 1.45;">새로운 모임을 직접 주최하거나, 초대받은 모임에 참여해보세요!</div>
            <div style="display: flex; justify-content: center; gap: 8px; flex-wrap: wrap;">
              <button type="button" id="emptyCreateMeetingBtn" style="background: #2563EB; color: #FFFFFF; border: none; padding: 8px 16px; border-radius: 8px; font-size: 0.82rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                + 새 모임 주최하기
              </button>
              <button type="button" id="emptyJoinMeetingBtn" style="background: #FFFFFF; color: #059669; border: 1.5px solid #059669; padding: 8px 16px; border-radius: 8px; font-size: 0.82rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                초대 코드로 참여하기
              </button>
            </div>
          </div>
        `;
        const createBtn = document.getElementById('emptyCreateMeetingBtn');
        if (createBtn) {
          createBtn.addEventListener('click', () => {
            showScreen('main', 'host');
          });
        }
        const joinBtn = document.getElementById('emptyJoinMeetingBtn');
        if (joinBtn) {
          joinBtn.addEventListener('click', () => {
            showScreen('main', 'guest');
          });
        }
      }
      return;
    }

    recentMeetingsCard.style.display = 'block';
    recentMeetingsList.innerHTML = '';

    filteredList.forEach(m => {
      const item = document.createElement('div');
      item.style.cssText = 'display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px; font-size: 0.88rem; gap: 10px; transition: all 0.15s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.02); position: relative;';
      
      const hostUrl = `/m/${m.id}?host=${encodeURIComponent(m.hostToken || '')}`;
      const guestUrl = `/m/${m.id}`;
      const targetUrl = m.isHost ? hostUrl : guestUrl;

      // 전체 탭일 때만 주최자 노란색 배지 표출, 전체가 아닐 때(주최/참여 탭)는 배지 및 '내가 주최한 모임' 문구 제거
      const isAllFilter = (currentRecentFilter === 'all');
      const roleBadge = (isAllFilter && m.isHost)
        ? `<span style="background: #FEF3C7; color: #D97706; font-size: 0.74rem; padding: 2px 7px; border-radius: 6px; font-weight: 700; display: inline-flex; align-items: center; gap: 2px;">주최자</span>`
        : '';

      const dateStr = m.createdAt ? new Date(m.createdAt).toLocaleDateString('ko-KR') : '';

      // 그룹 배지 (주최/참여 무관 원하는 그룹으로 지정 가능)
      const assignedGroup = meetingGroupMap[m.id] || null;
      const groupBadgeHtml = `
        <div class="meeting-group-picker-wrap" style="position: relative; display: inline-block;">
          <button type="button" class="btn-group-toggle" data-id="${m.id}" title="모임 그룹 변경" style="background: ${assignedGroup ? '#EEF2FF' : '#F8FAFC'}; color: ${assignedGroup ? '#4338CA' : '#94A3B8'}; border: 1px ${assignedGroup ? 'solid #C7D2FE' : 'dashed #CBD5E1'}; font-size: 0.72rem; padding: 2px 7px; border-radius: 6px; cursor: pointer; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;">
            ${assignedGroup ? `📁 ${escapeHtml(assignedGroup)} ▾` : `+ 그룹 지정 ▾`}
          </button>
          <div class="group-dropdown-menu" id="groupMenu_${m.id}" style="display: none; position: absolute; top: calc(100% + 4px); left: 0; z-index: 1000; min-width: 140px; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 8px; box-shadow: 0 4px 14px rgba(0,0,0,0.12); padding: 5px 0;">
            <div style="font-size: 0.72rem; font-weight: 700; color: #94A3B8; padding: 4px 10px; border-bottom: 1px solid #F1F5F9;">
              📁 그룹 선택
            </div>
            ${userCustomGroups.map(g => `
              <button type="button" class="btn-select-group-opt" data-id="${m.id}" data-group="${escapeHtml(g)}" style="width: 100%; text-align: left; background: none; border: none; padding: 6px 12px; font-size: 0.8rem; cursor: pointer; color: ${assignedGroup === g ? '#4F46E5' : '#334155'}; font-weight: ${assignedGroup === g ? '700' : '500'}; display: flex; align-items: center; justify-content: space-between;">
                <span>📁 ${escapeHtml(g)}</span>
                ${assignedGroup === g ? '<span style="color: #4F46E5;">✓</span>' : ''}
              </button>
            `).join('')}
            <div style="border-top: 1px solid #F1F5F9; margin: 3px 0;"></div>
            <button type="button" class="btn-select-group-opt" data-id="${m.id}" data-group="" style="width: 100%; text-align: left; background: none; border: none; padding: 5px 12px; font-size: 0.78rem; cursor: pointer; color: #64748B;">
              ✕ 그룹 해제 (미분류)
            </button>
            <button type="button" class="btn-open-manage-modal" style="width: 100%; text-align: left; background: none; border: none; padding: 5px 12px; font-size: 0.78rem; cursor: pointer; color: #4F46E5; font-weight: 600; border-top: 1px solid #F1F5F9;">
              ⚙️ 그룹 관리...
            </button>
          </div>
        </div>
      `;

      const deleteBtnHtml = `
        <button type="button" class="btn-del-recent" data-id="${m.id}" data-name="${escapeHtml(m.name)}" data-role="${m.isHost ? 'host' : 'guest'}" data-token="${escapeHtml(m.hostToken || '')}" style="background: #FFFFFF; border: 1.5px solid #FECACA; color: #EF4444; padding: 5px 8px; font-size: 0.88rem; border-radius: 6px; cursor: pointer; white-space: nowrap; font-weight: 600; display: inline-flex; align-items: center; justify-content: center;" title="모임 삭제">
          🗑️
        </button>
      `;

      const unvotedMap = JSON.parse(localStorage.getItem('allmeet_unvoted_map') || '{}');
      const isUnvoted = Boolean(m.has_unvoted || unvotedMap[m.id]);

      item.innerHTML = `
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; align-items: center; gap: 5px; margin-bottom: 4px; flex-wrap: wrap;">
            ${roleBadge}
            ${groupBadgeHtml}
          </div>
          <div class="meeting-card-title-wrap" style="font-weight: 800; color: #0F172A; font-size: 0.92rem; margin-bottom: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.35; display: flex; align-items: center; cursor: pointer;" title="${escapeHtml(m.name || '모임')}">
            <span class="meeting-card-title-text" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(m.name || '모임')}">${escapeHtml(m.name || '모임')}</span>
            <span class="red-alarm-dot" data-id="${m.id}" style="display: ${isUnvoted ? 'inline-block' : 'none'}; width: 8px; height: 8px; background: #EF4444; border-radius: 50%; vertical-align: middle; margin-left: 6px; box-shadow: 0 0 5px rgba(239, 68, 68, 0.8); flex-shrink: 0;" title="투표 안한 항목이 있습니다"></span>
          </div>
          <div style="font-size: 0.74rem; color: #94A3B8;">
            ${dateStr}
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
          <button type="button" class="btn-meeting-news" data-id="${m.id}" data-name="${escapeHtml(m.name || '모임')}" data-url="${targetUrl}" style="background: #EEF2FF; border: 1px solid #C7D2FE; color: #4338CA; padding: 5px 9px; font-size: 0.78rem; border-radius: 6px; white-space: nowrap; font-weight: 700; cursor: pointer;">
            모임 소식
          </button>
          <a href="${targetUrl}" style="background: #4F46E5; border: 1px solid #4F46E5; color: #FFFFFF; padding: 5px 12px; font-size: 0.8rem; text-decoration: none; border-radius: 6px; white-space: nowrap; font-weight: 700;">
            참여
          </a>
          ${deleteBtnHtml}
        </div>
      `;
      recentMeetingsList.appendChild(item);

      // 비동기 투표 미참여 여부 체크
      checkMeetingUnvotedStatus(m.id);
    });

    // 모바일 등에서 긴 모임 제목 터치/클릭 시 전체 제목 토글 표시
    recentMeetingsList.querySelectorAll('.meeting-card-title-wrap').forEach(wrap => {
      wrap.addEventListener('click', (e) => {
        e.stopPropagation();
        const span = wrap.querySelector('.meeting-card-title-text');
        if (!span) return;
        const isExpanded = wrap.getAttribute('data-expanded') === 'true';
        if (isExpanded) {
          wrap.setAttribute('data-expanded', 'false');
          wrap.style.whiteSpace = 'nowrap';
          wrap.style.overflow = 'hidden';
          span.style.whiteSpace = 'nowrap';
          span.style.overflow = 'hidden';
          span.style.textOverflow = 'ellipsis';
          span.style.wordBreak = 'normal';
        } else {
          wrap.setAttribute('data-expanded', 'true');
          wrap.style.whiteSpace = 'normal';
          wrap.style.overflow = 'visible';
          span.style.whiteSpace = 'normal';
          span.style.overflow = 'visible';
          span.style.textOverflow = 'clip';
          span.style.wordBreak = 'break-word';
        }
      });
    });

    // 그룹 드롭다운 토글 및 선택 바인딩
    recentMeetingsList.querySelectorAll('.btn-group-toggle').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mId = btn.getAttribute('data-id');
        const menu = document.getElementById(`groupMenu_${mId}`);
        // 다른 열려있는 드롭다운 닫기
        recentMeetingsList.querySelectorAll('.group-dropdown-menu').forEach(m => {
          if (m !== menu) m.style.display = 'none';
        });
        if (menu) {
          menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
        }
      });
    });

    // 그룹 옵션 선택 이벤트
    recentMeetingsList.querySelectorAll('.btn-select-group-opt').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mId = btn.getAttribute('data-id');
        const group = btn.getAttribute('data-group');
        setMeetingGroupApi(mId, group);
      });
    });

    // 드롭다운 내 "그룹 관리..." 클릭
    recentMeetingsList.querySelectorAll('.btn-open-manage-modal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openManageGroupsModal();
      });
    });

    // 바깥 클릭 시 모든 그룹 드롭다운 닫기
    document.addEventListener('click', () => {
      if (recentMeetingsList) {
        recentMeetingsList.querySelectorAll('.group-dropdown-menu').forEach(m => {
          m.style.display = 'none';
        });
      }
    }, { once: true });

    // 모임 소식 보기 버튼 이벤트 바인딩
    recentMeetingsList.querySelectorAll('.btn-meeting-news').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mId = btn.getAttribute('data-id');
        const mName = btn.getAttribute('data-name');
        const mUrl = btn.getAttribute('data-url');
        openMeetingNewsModal(mId, mName, mUrl);
      });
    });

    // 삭제 버튼 이벤트 바인딩
    recentMeetingsList.querySelectorAll('.btn-del-recent').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = {
          id: btn.getAttribute('data-id'),
          name: btn.getAttribute('data-name'),
          role: btn.getAttribute('data-role'),
          hostToken: btn.getAttribute('data-token')
        };
        openDeleteRecentModal(target);
      });
    });
  }

  // 비동기 투표 미참여 확인 및 빨간 알람 점 표시
  async function checkMeetingUnvotedStatus(meetingId) {
    if (!meetingId) return;
    try {
      const unvotedMap = JSON.parse(localStorage.getItem('allmeet_unvoted_map') || '{}');
      if (typeof unvotedMap[meetingId] !== 'undefined') {
        updateMeetingAlarmDot(meetingId, unvotedMap[meetingId]);
        return;
      }
      const res = await fetch(`/api/meetings/${meetingId}`);
      if (!res.ok) return;
      const data = await res.json();
      const m = data.meeting || data;
      const currentNick = (currentUser && currentUser.nickname) ? currentUser.nickname.trim() : '';

      // 1. 날짜 투표: 일정이 확정되지 않은 상태(!isDateConfirmed)
      const isDateConfirmed = Boolean(m.meeting_time && m.meeting_time !== '일정 조율 중' && m.meeting_time !== '일정 미정');
      let hasUnvotedDate = false;
      if (!isDateConfirmed) {
        let userVotedDate = false;
        if (Array.isArray(m.time_votes) && currentNick) {
          userVotedDate = m.time_votes.some(v => (v.nickname && v.nickname.trim().toLowerCase() === currentNick.toLowerCase()));
        }
        if (!userVotedDate) hasUnvotedDate = true;
      }

      // 2. 투표(장소/기타): 진행 중인 투표가 있는 경우
      let hasUnvotedPoll = false;
      if (Array.isArray(m.polls)) {
        for (const p of m.polls) {
          if (p.is_closed) continue;
          let userVoted = false;
          if (Array.isArray(p.votes) && currentNick) {
            userVoted = p.votes.some(v => (v.nickname && v.nickname.trim().toLowerCase() === currentNick.toLowerCase()));
          }
          if (!userVoted) {
            hasUnvotedPoll = true;
            break;
          }
        }
      }

      const hasAnyUnvoted = hasUnvotedDate || hasUnvotedPoll;
      unvotedMap[meetingId] = hasAnyUnvoted;
      localStorage.setItem('allmeet_unvoted_map', JSON.stringify(unvotedMap));
      updateMeetingAlarmDot(meetingId, hasAnyUnvoted);
    } catch (e) {
      // 무시
    }
  }

  function updateMeetingAlarmDot(meetingId, isUnvoted) {
    const dots = document.querySelectorAll(`.red-alarm-dot[data-id="${meetingId}"]`);
    dots.forEach(dot => {
      dot.style.display = isUnvoted ? 'inline-block' : 'none';
    });
  }

  // 필터 탭 클릭 이벤트 바인딩
  document.querySelectorAll('.recent-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter') || 'all';
      renderRecentMeetings(filter);
    });
  });

  // 모임 목록 정렬 셀렉트 이벤트 바인딩
  if (recentSortSelect) {
    recentSortSelect.addEventListener('change', () => {
      currentRecentSort = recentSortSelect.value || 'newest';
      renderRecentMeetings();
    });
  }

  // 모임 소식 보기 모달
  const meetingNewsModal = document.getElementById('meetingNewsModal');
  const newsModalMeetingTitle = document.getElementById('newsModalMeetingTitle');
  const newsModalLoading = document.getElementById('newsModalLoading');
  const newsModalBody = document.getElementById('newsModalBody');
  const newsModalEnterBtn = document.getElementById('newsModalEnterBtn');
  const closeNewsModalBtn = document.getElementById('closeNewsModalBtn');
  const newsModalCloseBtn = document.getElementById('newsModalCloseBtn');
  const newsModalCloseBottomBtn = document.getElementById('newsModalCloseBottomBtn');

  function closeMeetingNewsModal() {
    if (meetingNewsModal) meetingNewsModal.style.display = 'none';
  }

  if (closeNewsModalBtn) closeNewsModalBtn.addEventListener('click', closeMeetingNewsModal);
  if (newsModalCloseBtn) newsModalCloseBtn.addEventListener('click', closeMeetingNewsModal);
  if (newsModalCloseBottomBtn) newsModalCloseBottomBtn.addEventListener('click', closeMeetingNewsModal);
  if (meetingNewsModal) {
    meetingNewsModal.addEventListener('click', (e) => {
      if (e.target === meetingNewsModal) closeMeetingNewsModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && meetingNewsModal && meetingNewsModal.style.display !== 'none') {
      closeMeetingNewsModal();
    }
  });

  async function openMeetingNewsModal(meetingId, meetingName, targetUrl) {
    if (!meetingNewsModal) return;
    if (newsModalMeetingTitle) newsModalMeetingTitle.textContent = meetingName || '모임 진행 현황';
    if (newsModalEnterBtn) newsModalEnterBtn.href = targetUrl || `/m/${meetingId}`;
    if (newsModalLoading) newsModalLoading.style.display = 'block';
    if (newsModalBody) {
      newsModalBody.style.display = 'none';
      newsModalBody.innerHTML = '';
    }
    meetingNewsModal.style.display = 'flex';

    try {
      const res = await fetch(`/api/meetings/${meetingId}`);
      if (!res.ok) throw new Error('모임 정보를 불러올 수 없습니다.');
      const data = await res.json();
      const m = data.meeting || {};

      // 현재 사용자의 닉네임 탐색
      let myNick = '';
      if (currentUser && currentUser.nickname) myNick = currentUser.nickname.trim();
      if (!myNick) {
        myNick = (localStorage.getItem(`guest_nickname_${meetingId}`) || localStorage.getItem('voter_name') || '').trim();
      }
      if (!myNick && m.is_host) {
        myNick = (m.host_nickname || m.host_name || '').trim();
      }
      const myParticipantId = localStorage.getItem('allmeet_participant_id') || '';

      if (newsModalLoading) newsModalLoading.style.display = 'none';
      if (newsModalBody) {
        newsModalBody.style.display = 'flex';
        
        // 1. 일정 진행 현황 및 투표 여부
        const dtStr = m.meeting_time || m.meeting_date || '일정 조율 중';
        const isDateConfirmed = Boolean(
          m.confirmed_datetime ||
          (m.meeting_time && m.meeting_time !== '일정 조율 중' && m.meeting_time !== '일정 미정')
        );

        let hasVotedDate = false;
        const datePoll = m.date_poll || {};
        const dateParticipants = datePoll.participants || {};
        if (isDateConfirmed) {
          hasVotedDate = true;
        } else if (m.is_date_poll || m.date_poll) {
          if (myNick && (dateParticipants[myNick] || Object.keys(dateParticipants).some(k => k.trim().toLowerCase() === myNick.toLowerCase()))) {
            hasVotedDate = true;
          }
        }

        let dateBadgeText = '';
        let dateBadgeStyle = '';
        if (isDateConfirmed) {
          dateBadgeText = '일시 확정';
          dateBadgeStyle = 'background: #DCFCE7; color: #166534; border: 1px solid #86EFAC;';
        } else if (hasVotedDate) {
          dateBadgeText = '투표 완료';
          dateBadgeStyle = 'background: #DCFCE7; color: #166534; border: 1px solid #86EFAC;';
        } else {
          dateBadgeText = '투표 안함';
          dateBadgeStyle = 'background: #FEE2E2; color: #DC2626; border: 1px solid #FCA5A5;';
        }

        const dateHtml = `
          <div style="background: #EEF2F6; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 5px rgba(15, 23, 42, 0.05);">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 1.15rem; line-height: 1;">📅</span>
              <div>
                <div style="color: #475569; font-size: 0.72rem; font-weight: 700; margin-bottom: 2px;">모임 일시</div>
                <div style="font-weight: 800; color: #0F172A; font-size: 0.92rem; letter-spacing: -0.2px;">
                  ${escapeHtml(dtStr)}
                  ${(!isDateConfirmed && !hasVotedDate) ? '<span style="color: #DC2626; font-size: 0.74rem; font-weight: 700; margin-left: 4px;">(미투표)</span>' : ''}
                </div>
              </div>
            </div>
            <span style="font-size: 0.72rem; padding: 3px 8px; border-radius: 6px; font-weight: 800; ${dateBadgeStyle}">
              ${dateBadgeText}
            </span>
          </div>
        `;
        
        // 2. 장소 투표 현황 및 투표 여부
        const polls = Array.isArray(m.polls) ? m.polls : (m.poll ? [m.poll] : []);
        let pollStatusHtml = '';
        let hasUnvotedPoll = false;

        if (polls.length > 0) {
          const p = polls[0];
          const isClosed = Boolean(p.is_closed);
          const voteCounts = p.vote_counts || {};
          let maxV = -1;
          let topName = '';
          const allPlaces = m.candidate_places || [];
          const customOptions = p.custom_options || [];

          Object.keys(voteCounts).forEach(k => {
            const v = voteCounts[k];
            if (v > maxV) {
              maxV = v;
              const foundPlace = allPlaces.find(pl => String(pl.id) === String(k));
              if (foundPlace) {
                topName = foundPlace.place_name;
              } else {
                const foundOpt = customOptions.find(opt => String(opt.id) === String(k));
                if (foundOpt) {
                  topName = foundOpt.text;
                } else {
                  topName = k;
                }
              }
            }
          });

          // 내 투표 여부 판별
          let hasVotedPoll = false;
          const pVotes = p.votes || {};
          const pVoterDetails = p.voter_details || {};
          const myVotes = p.my_votes || m.my_voted_places || [];
          if (myVotes && myVotes.length > 0) {
            hasVotedPoll = true;
          } else if (myParticipantId && pVotes[myParticipantId]) {
            hasVotedPoll = true;
          } else if (myNick) {
            hasVotedPoll = Object.keys(pVotes).some(vid => {
              const vname = (pVoterDetails[vid] && pVoterDetails[vid].name) || vid;
              return vname.trim().toLowerCase() === myNick.toLowerCase() || vid === myParticipantId;
            });
          }

          if (!isClosed && !hasVotedPoll) {
            hasUnvotedPoll = true;
          }

          let pollBadgeText = '';
          let pollBadgeStyle = '';
          if (isClosed) {
            pollBadgeText = '투표 마감';
            pollBadgeStyle = 'background: #E2E8F0; color: #334155; border: 1px solid #CBD5E1;';
          } else if (hasVotedPoll) {
            pollBadgeText = '투표 완료';
            pollBadgeStyle = 'background: #DCFCE7; color: #166534; border: 1px solid #86EFAC;';
          } else {
            pollBadgeText = '투표 안함';
            pollBadgeStyle = 'background: #FEE2E2; color: #DC2626; border: 1px solid #FCA5A5;';
          }

          pollStatusHtml = `
            <div style="background: #EEF2F6; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 12px 14px; box-shadow: 0 2px 5px rgba(15, 23, 42, 0.05);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span style="font-size: 1rem; line-height: 1;">🗳️</span>
                  <span style="color: #475569; font-size: 0.72rem; font-weight: 700;">장소 투표 현황</span>
                </div>
                <span style="font-size: 0.72rem; padding: 2px 8px; border-radius: 6px; font-weight: 800; ${pollBadgeStyle}">
                  ${pollBadgeText}
                </span>
              </div>
              <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 8px;">
                <div style="color: #0F172A; font-weight: 800; font-size: 0.91rem; letter-spacing: -0.2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                  ${escapeHtml(p.title || '장소 투표')}
                  ${(!isClosed && !hasVotedPoll) ? '<span style="color: #DC2626; font-size: 0.74rem; font-weight: 700; margin-left: 4px;">(미투표)</span>' : ''}
                </div>
                ${maxV > 0 ? `
                  <div style="color: #4338CA; font-weight: 800; font-size: 0.82rem; white-space: nowrap; flex-shrink: 0; display: inline-flex; align-items: center; gap: 4px;">
                    <span style="background: #E0E7FF; color: #3730A3; padding: 1px 5px; border-radius: 4px; font-size: 0.7rem; font-weight: 800;">1위</span>
                    <span style="max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #1E1B4B;" title="${escapeHtml(topName)}">${escapeHtml(topName)}</span>
                    <span style="color: #4338CA; font-weight: 700; font-size: 0.76rem;">(${maxV}표)</span>
                  </div>
                ` : '<div style="color: #94A3B8; font-size: 0.76rem; font-weight: 600;">아직 투표 없음</div>'}
              </div>
            </div>
          `;
        } else {
          pollStatusHtml = `
            <div style="background: #EEF2F6; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 12px 14px; display: flex; align-items: center; gap: 8px; box-shadow: 0 2px 5px rgba(15, 23, 42, 0.05);">
              <span style="font-size: 1rem; line-height: 1;">🗳️</span>
              <span style="color: #64748B; font-size: 0.82rem; font-weight: 600;">진행 중인 장소 투표가 없습니다.</span>
            </div>
          `;
        }

        // 모임 전체 미투표 항목 여부 판별 (일정 미투표 or 장소 미투표)
        const hasUnvotedDate = (!isDateConfirmed && (m.is_date_poll || m.date_poll) && !hasVotedDate);
        const hasAnyUnvoted = hasUnvotedDate || hasUnvotedPoll;

        if (newsModalMeetingTitle) {
          const baseTitle = m.meeting_name || m.title || meetingName || '모임 진행 현황';
          newsModalMeetingTitle.textContent = baseTitle;
        }

        // 로컬 캐시 맵 업데이트 & 목록의 빨간 점도 즉시 동기화
        try {
          const unvotedMap = JSON.parse(localStorage.getItem('allmeet_unvoted_map') || '{}');
          unvotedMap[meetingId] = hasAnyUnvoted;
          localStorage.setItem('allmeet_unvoted_map', JSON.stringify(unvotedMap));
          const listDot = document.querySelector(`.red-alarm-dot[data-id="${meetingId}"]`);
          if (listDot) {
            listDot.style.display = hasAnyUnvoted ? 'inline-block' : 'none';
          }
        } catch (e) {}

        // 3. 시간표/확정 코스
        const confirmedSch = m.confirmed_schedule || [];
        let schHtml = '';
        if (confirmedSch.length > 0) {
          schHtml = `
            <div style="background: #EEF2F6; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 12px 14px; box-shadow: 0 2px 5px rgba(15, 23, 42, 0.05);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span style="font-size: 1rem; line-height: 1;">🗺️</span>
                  <span style="color: #475569; font-size: 0.72rem; font-weight: 700;">확정 코스 & 시간표</span>
                </div>
                <span style="font-size: 0.72rem; padding: 2px 8px; border-radius: 6px; font-weight: 800; background: #FEF3C7; color: #92400E; border: 1px solid #FCD34D;">최종 코스</span>
              </div>
              <div style="display: flex; flex-direction: column; gap: 7px;">
                ${confirmedSch.map((s, idx) => `
                  <div style="display: flex; align-items: center; gap: 8px; font-size: 0.86rem;">
                    <span style="display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 6px; background: #FFFFFF; color: #4338CA; font-size: 0.72rem; font-weight: 800; flex-shrink: 0; border: 1px solid #CBD5E1; box-shadow: 0 1px 2px rgba(0,0,0,0.04);">${idx + 1}</span>
                    <span style="font-weight: 800; color: #0F172A; letter-spacing: -0.2px;">${escapeHtml(s.place_name || s.category || '장소')}</span>
                    <span style="color: #64748B; font-size: 0.76rem; font-weight: 600;">· ${escapeHtml(s.round_title || `${idx + 1}차`)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }

        // 4. 정산 현황
        const settlement = m.settlement || {};
        const totalExp = settlement.total_expense || 0;
        let setHtml = '';
        if (totalExp > 0) {
          const memberStates = settlement.member_states || {};

          // 현재 사용자의 닉네임 탐색 (로그인 유저 / 게스트 저장 닉네임 / 투표자 닉네임 / 주최자)
          let myNick = '';
          if (currentUser && currentUser.nickname) myNick = currentUser.nickname.trim();
          if (!myNick) {
            myNick = (localStorage.getItem(`guest_nickname_${meetingId}`) || localStorage.getItem('voter_name') || '').trim();
          }
          if (!myNick && m.is_host) {
            myNick = (m.host_nickname || m.host_name || '').trim();
          }

          let matchedMember = null;
          if (myNick) {
            if (memberStates[myNick]) {
              matchedMember = memberStates[myNick];
            } else {
              const matchedKey = Object.keys(memberStates).find(k => {
                const cleanK = k.trim().toLowerCase();
                const cleanMy = myNick.toLowerCase();
                return cleanK === cleanMy || cleanK.includes(cleanMy) || cleanMy.includes(cleanK);
              });
              if (matchedKey) matchedMember = memberStates[matchedKey];
            }
          }

          // 개인별 정산액 및 송금 상태 산출
          const myAmount = (matchedMember && matchedMember.calculated_amount !== undefined)
            ? matchedMember.calculated_amount
            : (settlement.amount_per_person || Math.round(totalExp / Math.max(1, settlement.attendee_count || 1)));

          const transferStatus = (matchedMember && matchedMember.transfer_status) ? matchedMember.transfer_status.toUpperCase() : 'PENDING';

          let statusBadgeText = '아직 안 냄';
          let statusBadgeBg = '#FEE2E2';
          let statusBadgeColor = '#DC2626';
          let statusBadgeBorder = '#FECACA';

          if (transferStatus === 'CONFIRMED') {
            statusBadgeText = '송금 완료';
            statusBadgeBg = '#DCFCE7';
            statusBadgeColor = '#166534';
            statusBadgeBorder = '#86EFAC';
          } else if (transferStatus === 'SENT') {
            statusBadgeText = '송금 확인중';
            statusBadgeBg = '#FEF3C7';
            statusBadgeColor = '#92400E';
            statusBadgeBorder = '#FCD34D';
          }

          setHtml = `
            <div style="background: #EEF2F6; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 12px 14px; box-shadow: 0 2px 5px rgba(15, 23, 42, 0.05);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span style="font-size: 1rem; line-height: 1;">💳</span>
                  <span style="color: #475569; font-size: 0.72rem; font-weight: 700;">모임 정산</span>
                </div>
                <a href="/m/${meetingId}/settlement" style="font-size: 0.74rem; color: #4338CA; font-weight: 800; text-decoration: none; display: flex; align-items: center; gap: 2px;">상세 내역 ›</a>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <div style="font-size: 0.92rem; font-weight: 800; color: #0F172A; letter-spacing: -0.2px;">총 ${totalExp.toLocaleString()}원</div>
                <div style="display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;">
                  <span style="font-size: 0.82rem; color: #1E293B; font-weight: 800;">내 정산액 <span style="color: #4338CA;">${myAmount.toLocaleString()}원</span></span>
                  <span style="font-size: 0.72rem; padding: 2px 6px; border-radius: 5px; font-weight: 800; background: ${statusBadgeBg}; color: ${statusBadgeColor}; border: 1px solid ${statusBadgeBorder};">
                    ${statusBadgeText}
                  </span>
                </div>
              </div>
            </div>
          `;
        }

        newsModalBody.innerHTML = `
          ${dateHtml}
          ${pollStatusHtml}
          ${schHtml}
          ${setHtml}
        `;
      }
    } catch (err) {
      if (newsModalLoading) newsModalLoading.style.display = 'none';
      if (newsModalBody) {
        newsModalBody.style.display = 'flex';
        newsModalBody.innerHTML = `
          <div style="text-align: center; padding: 20px 10px; color: var(--danger); font-size: 0.85rem;">
            모임 소식을 불러오지 못했습니다.
          </div>
        `;
      }
    }
  }

  function saveToRecentMeetings(id, name, hostToken, role) {
    try {
      let list = [];
      const stored = localStorage.getItem('allmeet_recent_meetings');
      if (stored) {
        list = JSON.parse(stored);
      }
      const existing = list.find(m => m.id === id);
      const isHost = Boolean(hostToken || (existing && existing.isHost) || role === 'host');
      const token = hostToken || (existing ? existing.hostToken : (localStorage.getItem(`host_token_${id}`) || null));
      const finalRole = isHost ? 'host' : 'guest';

      list = list.filter(m => m.id !== id);
      list.unshift({
        id,
        name: name || (existing ? existing.name : '모임'),
        hostToken: token,
        role: finalRole,
        isHost: isHost,
        createdAt: (existing && existing.createdAt) || new Date().toISOString()
      });
      localStorage.setItem('allmeet_recent_meetings', JSON.stringify(list.slice(0, 30)));
    } catch (e) {}
  }

  // ==========================================
  // S-01 모임 생성 폼 제출
  // ==========================================
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = meetingNameInput.value.trim();
    let meetingTime = '';
    let candidateDates = [];
    if (isSchedulePollMode) {
      if (selectedCandidateDates.size < 1) {
        if (typeof showToast === 'function') showToast('후보 날짜를 최소 1일 이상 선택해 주세요.');
        return;
      }
      const startTime = pollTimeStart ? pollTimeStart.value : '11:00';
      const endTime = pollTimeEnd ? pollTimeEnd.value : '23:00';
      if (startTime >= endTime) {
        if (typeof showToast === 'function') showToast('종료 시간은 시작 시간보다 늦어야 합니다.');
        return;
      }
      meetingTime = '일정 조율 중';
      candidateDates = Array.from(selectedCandidateDates).sort();
    } else {
      if (isDirectTimeMode) {
        meetingTime = meetingTimeDirect ? meetingTimeDirect.value.trim() : '';
      } else if (meetingDate && meetingDate.value) {
        meetingTime = formatSelectedDateTime(meetingDate.value, meetingTimeVal ? meetingTimeVal.value : '');
      }
    }
    const hostNickname = hostNicknameInput ? hostNicknameInput.value.trim() : '';
    const roomPassword = meetingPasswordInput ? meetingPasswordInput.value.trim() || '1234' : '1234';
    const requireApproval = false; // [사용자 요구사항 1]: 주최자 승인제 전면 삭제 (링크로 온 회원은 바로 입장 및 저장)

    // 빈 값 검증 (스펙: 빈 값일 때 "모임 이름을 입력해 주세요.")
    if (!name) {
      validationMsg.style.display = 'block';
      meetingNameInput.focus();
      return;
    } else {
      validationMsg.style.display = 'none';
    }

    // 주최자 닉네임 필수 검증
    if (!hostNickname) {
      if (hostValidationMsg) hostValidationMsg.style.display = 'block';
      showToast('모임장 닉네임을 입력해 주세요.');
      if (hostNicknameInput) hostNicknameInput.focus();
      return;
    } else {
      if (hostValidationMsg) hostValidationMsg.style.display = 'none';
    }

    localStorage.setItem('voter_name', hostNickname);

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner" style="width: 20px; height: 20px; border-width: 2px;"></div> 생성 중...';

    try {
      const res = await fetch('/api/meetings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          meeting_name: name,
          meeting_time: meetingTime,
          host_name: hostNickname,
          password: roomPassword,
          require_approval: requireApproval,
          host_user_id: currentUser ? currentUser.id : null,
          is_date_poll: isSchedulePollMode,
          candidate_dates: candidateDates,
          time_range_start: isSchedulePollMode && pollTimeStart ? pollTimeStart.value : '11:00',
          time_range_end: isSchedulePollMode && pollTimeEnd ? pollTimeEnd.value : '23:00',
          slot_interval_minutes: isSchedulePollMode ? pollSlotIntervalMinutes : 60
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        // 주최자 토큰을 로컬스토리지에 저장
        localStorage.setItem(`host_token_${data.meeting_id}`, data.host_token);
        saveToRecentMeetings(data.meeting_id, name, data.host_token, 'host');

        currentCreatedMeeting = {
          id: data.meeting_id,
          name: name,
          time: meetingTime,
          password: roomPassword,
          hostToken: data.host_token
        };

        // 모바일/PC 어디서든 접근 가능한 베이스 주소 산출
        function getSharableBaseUrl() {
          return window.location.origin;
        }

        const baseOrigin = getSharableBaseUrl();
        // 공유 링크 구성 (일반 참여자용 링크 - 스마트폰 카톡에서도 접속 가능)
        const shareUrl = `${baseOrigin}/m/${data.meeting_id}`;
        // 주최자 접속용 링크 (호스트 토큰 포함)
        const hostUrl = `${window.location.origin}/m/${data.meeting_id}?host=${data.host_token}`;

        shareUrlInput.value = shareUrl;
        goToMeetingBtn.href = hostUrl;

        if (createdResultCard) createdResultCard.style.display = 'block';
        if (hostCreateCard) hostCreateCard.style.display = 'none';

        showToast('모임이 성공적으로 생성되었습니다.');
        await syncLocalMeetingsToServer();
        renderRecentMeetings();
      } else {
        showToast(data.message || '모임 생성에 실패했습니다. 다시 시도해 주세요.');
      }
    } catch (err) {
      showToast('모임 생성에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>🚀 모임 링크 생성하기</span>';
    }
  });

  // [REQ-H02] 모든 환경(모바일/PC/브라우저/템플릿) 대응 원스톱 카카오 초대장 공유
  if (shareKakaoOneStopBtn) {
    shareKakaoOneStopBtn.addEventListener('click', async () => {
      const name = currentCreatedMeeting ? currentCreatedMeeting.name : '모임';
      const timeStr = currentCreatedMeeting && currentCreatedMeeting.time ? `\n📅 일시: ${currentCreatedMeeting.time}` : '';
      const pin = currentCreatedMeeting && currentCreatedMeeting.password ? currentCreatedMeeting.password : '1234';
      const shareUrl = shareUrlInput.value;
      const text = `📢 [올밋] "${name}" 모임 초대장\n\n약속 장소 조율 및 투표방이 열렸습니다!${timeStr}\n🔑 비회원 웹 참여 비밀번호: ${pin}\n\n👇 아래 링크를 눌러 모임방에 참여하고 가고 싶은 장소에 투표해 주세요!\n${shareUrl}`;

      // 1. 스마트폰/PC 클립보드에 초대 텍스트 1순위 자동 복사
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch (err) {
        try {
          shareUrlInput.select();
          document.execCommand('copy');
          copied = true;
        } catch (e) {}
      }

      const jsKey = window.KAKAO_JAVASCRIPT_KEY || 'a1ffa2aafb1dd80f46a04354e8209954';
      const templateId = window.KAKAO_TEMPLATE_ID || 1678755;

      // 2. 카카오 공식 JavaScript SDK 우선 시도
      if (window.Kakao) {
        try {
          if (!window.Kakao.isInitialized()) {
            window.Kakao.init(jsKey);
          }
        } catch (initErr) {
          console.warn('Kakao init warning:', initErr);
        }

        if (window.Kakao.Share) {
          // 방법 2-A: 사용자 템플릿(1678755) 커스텀 공유
          try {
            window.Kakao.Share.sendCustom({
              templateId: Number(templateId),
              templateArgs: {
                title: `[올밋] ${name} 모임 초대장 💌`,
                description: `단톡방 친구들과 약속을 조율해 보세요!\n🔑 비회원 웹 참여 비밀번호: ${pin}`,
                link: shareUrl,
                web_url: shareUrl,
                mobile_web_url: shareUrl,
                url: shareUrl,
                pin: String(pin)
              },
              installTalk: true
            });
            showToast('💬 카카오톡 공유창이 열렸습니다! (클립보드 복사 완료)');
            return;
          } catch (customErr) {
            console.warn('Kakao sendCustom failed, fallback to sendDefault:', customErr);
          }

          // 방법 2-B: 기본 피드(feed) 템플릿 공유 (커스텀 템플릿 오류 시 100% 동작 보장)
          try {
            window.Kakao.Share.sendDefault({
              objectType: 'feed',
              content: {
                title: `[올밋] ${name}`,
                description: `약속 장소 투표방이 열렸습니다!${timeStr} (비회원 비밀번호: ${pin})`,
                imageUrl: 'https://cdn-icons-png.flaticon.com/512/854/854878.png',
                link: {
                  mobileWebUrl: shareUrl,
                  webUrl: shareUrl
                }
              },
              buttons: [
                {
                  title: '모임 투표하러 가기',
                  link: {
                    mobileWebUrl: shareUrl,
                    webUrl: shareUrl
                  }
                }
              ],
              installTalk: true
            });
            showToast('💬 카카오톡 공유창이 열렸습니다! (클립보드 복사 완료)');
            return;
          } catch (defaultErr) {
            console.warn('Kakao sendDefault fallback:', defaultErr);
          }
        }
      }

      // 3. 모바일 환경: 시스템 네이티브 웹 공유 API (카카오톡 앱 바로 선택 가능)
      const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (navigator.share && isMobile) {
        try {
          await navigator.share({
            title: `[올밋] ${name} 모임 초대장 💌`,
            text: text,
            url: shareUrl
          });
          return;
        } catch (shareErr) {
          if (shareErr.name === 'AbortError') return;
          console.warn('navigator.share failed:', shareErr);
        }
      }

      // 4. PC/웹 환경: 카카오 공식 웹 공유 팝업 창
      try {
        const sharerUrl = `https://sharer.kakao.com/talk/friends/picker/link?app_key=${encodeURIComponent(jsKey)}&shortener_url=${encodeURIComponent(shareUrl)}`;
        const popup = window.open(sharerUrl, 'kakao_share', 'width=460,height=660,scrollbars=yes');
        if (popup) {
          showToast('💬 카카오톡 공유 팝업이 열렸습니다! (클립보드 복사 완료)');
          return;
        }
      } catch (popupErr) {
        console.warn('Popup blocked:', popupErr);
      }

      // 5. 최종 클립보드 안내
      if (copied) {
        showToast('📢 초대 문구와 모임 링크가 복사되었습니다! 카톡 대화방에 붙여넣기(Ctrl+V) 해주세요.');
      } else {
        showToast('🔗 모임 링크: ' + shareUrl);
      }
    });
  }

  copyLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrlInput.value);
      showToast('참여 링크가 클립보드에 복사되었습니다!');
    } catch (err) {
      shareUrlInput.select();
      document.execCommand('copy');
      showToast('참여 링크가 복사되었습니다!');
    }
  });

  if (copyKakaoMsgBtn) {
    copyKakaoMsgBtn.addEventListener('click', async () => {
      const name = currentCreatedMeeting ? currentCreatedMeeting.name : '모임';
      const timeStr = currentCreatedMeeting && currentCreatedMeeting.time ? `\n📅 일시: ${currentCreatedMeeting.time}` : '';
      const passStr = currentCreatedMeeting && currentCreatedMeeting.password ? `\n🔑 비회원 웹 참여 비밀번호: ${currentCreatedMeeting.password}` : '\n🔑 비회원 웹 참여 비밀번호: 1234';
      const text = `📢 [올밋] "${name}" 모임 초대장\n\n약속 장소 조율 및 투표방이 열렸습니다!${timeStr}${passStr}\n\n👇 아래 링크를 눌러 모임방에 참여하고 가고 싶은 장소에 투표해 주세요!\n${shareUrlInput.value}`;

      try {
        await navigator.clipboard.writeText(text);
        showToast('💬 단톡방 초대 문구(비밀번호 포함)가 복사되었습니다!');
      } catch (err) {
        showToast('문구 복사에 실패했습니다.');
      }
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ==========================================
  // [화면 분리] 화면 1 (랜딩/로그인) vs 화면 2 (회원: 주최/참여, 비회원: 참여)
  // ==========================================
  const screenLanding = document.getElementById('screenLanding');
  const landingKakaoLoginBtn = document.getElementById('landingKakaoLoginBtn');
  const landingDemoLoginBtn = document.getElementById('landingDemoLoginBtn');
  const enterAsGuestBtn = document.getElementById('enterAsGuestBtn');

  const screenMainApp = document.getElementById('screenMainApp');
  const mainUserRoleBadge = document.getElementById('mainUserRoleBadge');
  const mainUserNickDisplay = document.getElementById('mainUserNickDisplay');
  const mainBackToLandingBtn = document.getElementById('mainBackToLandingBtn');
  const mainAuthActionBtn = document.getElementById('mainAuthActionBtn');
  const guestModeTopNotice = document.getElementById('guestModeTopNotice');
  const guestBannerLoginBtn = document.getElementById('guestBannerLoginBtn');

  const tabHostRoleBtn = document.getElementById('tabHostRoleBtn');
  const tabGuestRoleBtn = document.getElementById('tabGuestRoleBtn');
  const tabMyMeetingsBtn = document.getElementById('tabMyMeetingsBtn');
  const myMeetingsCountBadge = document.getElementById('myMeetingsCountBadge');
  const tabHostLockIcon = document.getElementById('tabHostLockIcon');
  const tabMyMeetingsLockIcon = document.getElementById('tabMyMeetingsLockIcon');
  const tabHostContent = document.getElementById('tabHostContent');
  const tabGuestContent = document.getElementById('tabGuestContent');
  const tabMyMeetingsContent = document.getElementById('tabMyMeetingsContent');

  const hostCreateCard = document.getElementById('hostCreateCard');
  const guestJoinCard = document.getElementById('guestJoinCard');

  const backToGatewayFromHostBtn = document.getElementById('backToGatewayFromHostBtn');
  const switchFromHostToGuestBtn = document.getElementById('switchFromHostToGuestBtn');
  const backToGatewayFromGuestBtn = document.getElementById('backToGatewayFromGuestBtn');
  const switchFromGuestToHostBtn = document.getElementById('switchFromGuestToHostBtn');
  const createAnotherMeetingBtn = document.getElementById('createAnotherMeetingBtn');

  const joinMeetingForm = document.getElementById('joinMeetingForm');
  const guestNicknameInput = document.getElementById('guestNicknameInput');
  const guestNicknameErrorMsg = document.getElementById('guestNicknameErrorMsg');
  const roomCodeInput = document.getElementById('roomCodeInput');
  const joinPasswordInput = document.getElementById('joinPasswordInput');
  const joinPasswordErrorMsg = document.getElementById('joinPasswordErrorMsg');
  const joinSubmitBtn = document.getElementById('joinSubmitBtn');
  const joinErrorMsg = document.getElementById('joinErrorMsg');
  const clipboardDetectBanner = document.getElementById('clipboardDetectBanner');
  const detectedLinkText = document.getElementById('detectedLinkText');
  const useClipboardLinkBtn = document.getElementById('useClipboardLinkBtn');

  // 호환용 더미 정의 (오류 방지)
  const roleSelectionGateway = null;
  const chooseHostCard = null;
  const chooseGuestCard = null;
  const hostLoginStartBtn = null;
  const guestOnlyStartBtn = null;
  const guestPromptLoginBtn = document.getElementById('guestPromptLoginBtn');
  const hostDashboardArea = null;
  const dashboardHostNickSpan = null;
  const dashboardLogoutBtn = null;
  const dashboardOpenCreateBtn = null;
  const dashboardOpenJoinBtn = null;

  let currentMainRole = 'my_meetings'; // 'my_meetings' | 'host' | 'guest'

  function showScreen(screen, subRole = null, updateHash = true) {
    // 하위 호환 처리 ('gateway' -> 'landing', 'host' -> 'main'/'host', 'guest' -> 'main'/'guest')
    let target = screen;
    if (target === 'gateway') {
      target = 'landing';
    } else if (target === 'host') {
      target = 'main';
      subRole = 'host';
    } else if (target === 'guest') {
      target = 'main';
      subRole = 'guest';
    }

    if (target === 'landing') {
      if (currentUser) {
        // [사용자 요구사항 3]: 로그인이 되었으면 로그아웃하지 않는 이상 첫 화면으로 가지 못하게 함
        showScreen('main', subRole || 'my_meetings', updateHash);
        return;
      }
      if (screenLanding) screenLanding.style.display = 'flex';
      if (screenMainApp) screenMainApp.style.display = 'none';
      if (recentMeetingsCard) recentMeetingsCard.style.display = 'none';
      if (openKakaoLoginModalBtn) openKakaoLoginModalBtn.style.display = 'none';
      if (updateHash && window.location.hash) {
        history.pushState('', document.title, window.location.pathname + window.location.search);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // target === 'main' (화면 2)
    if (screenLanding) screenLanding.style.display = 'none';
    if (screenMainApp) screenMainApp.style.display = 'flex';
    if (recentMeetingsCard) recentMeetingsCard.style.display = 'block';
    if (openKakaoLoginModalBtn) openKakaoLoginModalBtn.style.display = 'none';

    // 1. 헤더 사용자 프로필 / 뱃지 업데이트
    if (currentUser) {
      if (mainBackToLandingBtn) mainBackToLandingBtn.style.display = 'none';
      if (backToGatewayFromHostBtn) backToGatewayFromHostBtn.style.display = 'none';
      if (backToGatewayFromGuestBtn) backToGatewayFromGuestBtn.style.display = 'none';
      const guestWarn = document.getElementById('guestTabWarningBanner');
      if (guestWarn) guestWarn.style.display = 'none';
      if (switchFromGuestToHostBtn) switchFromGuestToHostBtn.textContent = '모임 주최하기 →';

      if (mainUserRoleBadge) {
        mainUserRoleBadge.textContent = '회원';
        mainUserRoleBadge.style.background = '#4F46E5';
      }
      if (mainUserNickDisplay) {
        mainUserNickDisplay.textContent = currentUser.nickname;
      }
      if (mainAuthActionBtn) {
        mainAuthActionBtn.textContent = '로그아웃';
        mainAuthActionBtn.style.display = 'inline-block';
      }
    } else {
      if (mainBackToLandingBtn) mainBackToLandingBtn.style.display = 'none';
      if (backToGatewayFromHostBtn) backToGatewayFromHostBtn.style.display = 'none';
      if (backToGatewayFromGuestBtn) backToGatewayFromGuestBtn.style.display = 'none';

      if (mainUserRoleBadge) {
        mainUserRoleBadge.textContent = '비회원';
        mainUserRoleBadge.style.background = '#64748B';
      }
      if (mainUserNickDisplay) {
        mainUserNickDisplay.textContent = '(게스트 모드)';
      }
      if (mainAuthActionBtn) {
        mainAuthActionBtn.textContent = '로그인';
        mainAuthActionBtn.style.display = 'inline-block';
      }
    }

    if (guestModeTopNotice) guestModeTopNotice.style.display = 'none';
    if (tabHostLockIcon) tabHostLockIcon.style.display = 'none';
    if (tabMyMeetingsLockIcon) tabMyMeetingsLockIcon.style.display = 'none';

    // 2. 탭 역할 결정 (기본: 나의 모임)
    currentMainRole = (subRole === 'guest' || subRole === 'host') ? subRole : 'my_meetings';

    // 3. 탭별 화면 전환 및 버튼 스타일 동기화 (모임생성: 로열블루, 모임참여: 에메랄드그린, 나의모임: 바이올렛퍼플)
    if (currentMainRole === 'guest') {
      // [모임참여 탭 활성화]
      if (tabHostRoleBtn) {
        tabHostRoleBtn.style.background = 'transparent';
        tabHostRoleBtn.style.color = '#2563EB';
        tabHostRoleBtn.style.opacity = '0.75';
        tabHostRoleBtn.style.fontWeight = '700';
        tabHostRoleBtn.style.boxShadow = 'none';
      }
      if (tabGuestRoleBtn) {
        tabGuestRoleBtn.style.background = '#059669';
        tabGuestRoleBtn.style.color = '#FFFFFF';
        tabGuestRoleBtn.style.opacity = '1';
        tabGuestRoleBtn.style.fontWeight = '800';
        tabGuestRoleBtn.style.boxShadow = '0 2px 8px rgba(5,150,105,0.32)';
      }
      if (tabMyMeetingsBtn) {
        tabMyMeetingsBtn.style.background = 'transparent';
        tabMyMeetingsBtn.style.color = '#9333EA';
        tabMyMeetingsBtn.style.opacity = '0.75';
        tabMyMeetingsBtn.style.fontWeight = '700';
        tabMyMeetingsBtn.style.boxShadow = 'none';
      }
      if (myMeetingsCountBadge) {
        myMeetingsCountBadge.style.background = '#F3E8FF';
        myMeetingsCountBadge.style.color = '#9333EA';
      }
      if (tabHostContent) tabHostContent.style.display = 'none';
      if (tabGuestContent) tabGuestContent.style.display = 'block';
      if (tabMyMeetingsContent) tabMyMeetingsContent.style.display = 'none';
      if (createdResultCard) createdResultCard.style.display = 'none';

      if (guestNicknameInput && currentUser && !guestNicknameInput.value) {
        guestNicknameInput.value = currentUser.nickname;
      }
      if (updateHash && window.location.hash !== '#guest') window.location.hash = 'guest';
      if (roomCodeInput) {
        setTimeout(() => {
          roomCodeInput.focus();
          checkClipboardForMeetingLink();
        }, 60);
      }
      renderRecentMeetings('guest');
    } else if (currentMainRole === 'host') {
      // [모임생성 (주최자) 탭 활성화]
      if (tabHostRoleBtn) {
        tabHostRoleBtn.style.background = '#2563EB';
        tabHostRoleBtn.style.color = '#FFFFFF';
        tabHostRoleBtn.style.opacity = '1';
        tabHostRoleBtn.style.fontWeight = '800';
        tabHostRoleBtn.style.boxShadow = '0 2px 8px rgba(37,99,235,0.32)';
      }
      if (tabGuestRoleBtn) {
        tabGuestRoleBtn.style.background = 'transparent';
        tabGuestRoleBtn.style.color = '#059669';
        tabGuestRoleBtn.style.opacity = '0.75';
        tabGuestRoleBtn.style.fontWeight = '700';
        tabGuestRoleBtn.style.boxShadow = 'none';
      }
      if (tabMyMeetingsBtn) {
        tabMyMeetingsBtn.style.background = 'transparent';
        tabMyMeetingsBtn.style.color = '#9333EA';
        tabMyMeetingsBtn.style.opacity = '0.75';
        tabMyMeetingsBtn.style.fontWeight = '700';
        tabMyMeetingsBtn.style.boxShadow = 'none';
      }
      if (myMeetingsCountBadge) {
        myMeetingsCountBadge.style.background = '#F3E8FF';
        myMeetingsCountBadge.style.color = '#9333EA';
      }
      if (tabHostContent) tabHostContent.style.display = 'block';
      if (tabGuestContent) tabGuestContent.style.display = 'none';
      if (tabMyMeetingsContent) tabMyMeetingsContent.style.display = 'none';
      if (hostCreateCard) hostCreateCard.style.display = 'block';
      if (createdResultCard) createdResultCard.style.display = 'none';

      if (hostNicknameInput && currentUser && !hostNicknameInput.value) {
        hostNicknameInput.value = currentUser.nickname;
      }
      if (updateHash && window.location.hash !== '#host') window.location.hash = 'host';
      renderRecentMeetings('host');
    } else {
      // [나의 모임 탭 활성화 (기본)]
      if (tabHostRoleBtn) {
        tabHostRoleBtn.style.background = 'transparent';
        tabHostRoleBtn.style.color = '#2563EB';
        tabHostRoleBtn.style.opacity = '0.75';
        tabHostRoleBtn.style.fontWeight = '700';
        tabHostRoleBtn.style.boxShadow = 'none';
      }
      if (tabGuestRoleBtn) {
        tabGuestRoleBtn.style.background = 'transparent';
        tabGuestRoleBtn.style.color = '#059669';
        tabGuestRoleBtn.style.opacity = '0.75';
        tabGuestRoleBtn.style.fontWeight = '700';
        tabGuestRoleBtn.style.boxShadow = 'none';
      }
      if (tabMyMeetingsBtn) {
        tabMyMeetingsBtn.style.background = '#9333EA';
        tabMyMeetingsBtn.style.color = '#FFFFFF';
        tabMyMeetingsBtn.style.opacity = '1';
        tabMyMeetingsBtn.style.fontWeight = '800';
        tabMyMeetingsBtn.style.boxShadow = '0 2px 8px rgba(147,51,234,0.32)';
      }
      if (myMeetingsCountBadge) {
        myMeetingsCountBadge.style.background = 'rgba(255, 255, 255, 0.28)';
        myMeetingsCountBadge.style.color = '#FFFFFF';
      }
      if (tabHostContent) tabHostContent.style.display = 'none';
      if (tabGuestContent) tabGuestContent.style.display = 'none';
      if (tabMyMeetingsContent) tabMyMeetingsContent.style.display = 'block';
      if (createdResultCard) createdResultCard.style.display = 'none';

      if (updateHash && window.location.hash !== '#my_meetings') window.location.hash = 'my_meetings';
      renderRecentMeetings('all');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // [안정화 함수]: 모임 생성 폼으로 완벽 초기화 복구 (빈 화면 방지, 이모지 팔레트 접기, 일정 날짜 확정됨 복구)
  function resetToCreateMeetingForm() {
    if (createdResultCard) createdResultCard.style.display = 'none';
    if (tabHostContent) tabHostContent.style.display = 'block';
    if (hostCreateCard) hostCreateCard.style.display = 'block';

    const formEl = document.getElementById('createMeetingForm');
    if (formEl) {
      formEl.style.display = 'block';
      formEl.reset();
    }

    // 1. 이모지 팔레트 접은 상태로 초기화 & 토글 버튼 텍스트 복구
    if (expandedEmojiPalette) {
      expandedEmojiPalette.style.display = 'none';
    }
    if (toggleEmojiPickerBtn) {
      toggleEmojiPickerBtn.textContent = '✨ 이모지 더보기';
    }

    // 2. 모임 일정 설정을 '날짜 확정됨' 모드로 완벽 리셋
    isSchedulePollMode = false;
    if (scheduleModeFixedBtn) {
      scheduleModeFixedBtn.style.background = '#FFFFFF';
      scheduleModeFixedBtn.style.color = '#4F46E5';
      scheduleModeFixedBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';
    }
    if (scheduleModePollBtn) {
      scheduleModePollBtn.style.background = 'transparent';
      scheduleModePollBtn.style.color = '#64748B';
      scheduleModePollBtn.style.boxShadow = 'none';
    }
    if (pickerTimeWrapper) {
      pickerTimeWrapper.style.display = 'block';
    }
    if (pollScheduleSection) {
      pollScheduleSection.style.display = 'none';
    }

    // 3. 직접 시간 입력 모드도 기본 달력/시간 선택 모드로 복구
    isDirectTimeMode = false;
    if (directTimeWrapper) {
      directTimeWrapper.style.display = 'none';
    }
    if (toggleDirectTimeBtn) {
      toggleDirectTimeBtn.textContent = '✏️ 직접 텍스트로 입력';
    }

    // 4. 후보 날짜 선택 내역 및 달력 뱃지 초기화
    if (selectedCandidateDates) {
      selectedCandidateDates.clear();
    }
    if (selectedDatesBadge) {
      selectedDatesBadge.textContent = '0일 선택됨';
    }
    if (typeof renderMiniCalendar === 'function') {
      renderMiniCalendar();
    }

    // 5. 슬롯 간격 초기화 (기본 60분)
    pollSlotIntervalMinutes = 60;
    if (slotInterval60Btn && slotInterval30Btn) {
      slotInterval60Btn.style.borderColor = '#4F46E5';
      slotInterval60Btn.style.background = '#EEF2FF';
      slotInterval60Btn.style.color = '#4F46E5';
      slotInterval30Btn.style.borderColor = '#E2E8F0';
      slotInterval30Btn.style.background = '#FFFFFF';
      slotInterval30Btn.style.color = '#64748B';
    }
    if (slotIntervalHint) {
      slotIntervalHint.style.display = 'none';
    }

    // 6. 입력값 및 안내 문구 정리
    if (meetingDate) meetingDate.value = '';
    if (meetingTimeVal) meetingTimeVal.value = '';
    if (meetingTimeDirect) meetingTimeDirect.value = '';
    if (formattedDateTimePreview) {
      formattedDateTimePreview.style.display = 'none';
    }
    if (validationMsg) validationMsg.style.display = 'none';
    if (hostValidationMsg) hostValidationMsg.style.display = 'none';

    // 7. 호스트 닉네임 복원
    if (currentUser && hostNicknameInput) {
      hostNicknameInput.value = currentUser.nickname;
    }

    showScreen('main', 'host');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // [사용자 요구사항 3]: 로그인 상태일 때 로고 및 홈 버튼 클릭 시 첫 화면으로 튕기지 않고 메인 모임생성 카드 정상 복구
  const appLogoLink = document.querySelector('.logo-area');
  const appHomeBtn = document.querySelector('.header-home-btn');
  const headerLogoLink = document.getElementById('headerLogoLink');
  [appLogoLink, appHomeBtn, headerLogoLink].forEach(el => {
    if (el) {
      el.addEventListener('click', (e) => {
        if (currentUser) {
          e.preventDefault();
          showScreen('main', 'my_meetings');
        }
      });
    }
  });

  // --- [화면 1] 이벤트 바인딩 ---
  if (landingKakaoLoginBtn) {
    landingKakaoLoginBtn.addEventListener('click', (e) => {
      e.preventDefault();
      startKakaoLogin(landingKakaoLoginBtn);
    });
  }

  if (enterAsGuestBtn) {
    enterAsGuestBtn.addEventListener('click', () => {
      // 비회원으로 화면 2 (참여자 모드) 진입
      showScreen('main', 'guest');
    });
  }

  // --- [화면 2] 상단 상태바 & 탭 이벤트 바인딩 ---
  if (mainBackToLandingBtn) {
    mainBackToLandingBtn.addEventListener('click', () => {
      if (currentUser) return; // 로그인 상태에서는 첫 화면 이동 차단
      showScreen('landing');
    });
  }

  if (mainAuthActionBtn) {
    mainAuthActionBtn.addEventListener('click', async () => {
      if (currentUser) {
        await handleLogout();
      } else {
        pendingActionAfterLogin = null;
        openKakaoModal();
      }
    });
  }

  if (guestBannerLoginBtn) {
    guestBannerLoginBtn.addEventListener('click', () => {
      pendingActionAfterLogin = 'host_create';
      openKakaoModal();
    });
  }

  // 1. 모임 주최자 탭 클릭 (모임생성 화면 즉시 전환)
  if (tabHostRoleBtn) {
    tabHostRoleBtn.addEventListener('click', () => {
      resetToCreateMeetingForm();
    });
  }

  // 2. 모임 참여자 탭 클릭 (모임참여 화면 즉시 전환)
  if (tabGuestRoleBtn) {
    tabGuestRoleBtn.addEventListener('click', () => {
      showScreen('main', 'guest');
    });
  }

  // 3. 나의 모임 탭 클릭 (나의모임 목록 즉시 전환)
  if (tabMyMeetingsBtn) {
    tabMyMeetingsBtn.addEventListener('click', () => {
      showScreen('main', 'my_meetings');
    });
  }

  // 기타 기존 전환 링크/버튼 호환
  if (switchFromHostToGuestBtn) {
    switchFromHostToGuestBtn.addEventListener('click', () => {
      showScreen('main', 'guest');
    });
  }

  if (switchFromGuestToHostBtn) {
    switchFromGuestToHostBtn.addEventListener('click', () => {
      resetToCreateMeetingForm();
    });
  }

  if (guestPromptLoginBtn) {
    guestPromptLoginBtn.addEventListener('click', () => {
      pendingActionAfterLogin = 'host_create';
      openKakaoModal();
    });
  }

  if (backToGatewayFromHostBtn) {
    backToGatewayFromHostBtn.addEventListener('click', () => {
      showScreen('landing');
    });
  }

  if (backToGatewayFromGuestBtn) {
    backToGatewayFromGuestBtn.addEventListener('click', () => {
      showScreen('landing');
    });
  }

  if (createAnotherMeetingBtn) {
    createAnotherMeetingBtn.addEventListener('click', (e) => {
      e.preventDefault();
      resetToCreateMeetingForm();
    });
  }

  // 브라우저 뒤로가기 / 앞으로가기 (해시 변경 동기화)
  function syncViewWithHash() {
    const hash = window.location.hash.toLowerCase();
    if (hash === '#host') {
      if (!currentUser) {
        pendingActionAfterLogin = 'host_create';
        openKakaoModal();
      } else {
        resetToCreateMeetingForm();
      }
    } else if (hash === '#guest') {
      showScreen('main', 'guest', false);
    } else {
      if (currentUser) {
        showScreen('main', 'my_meetings', false);
      } else {
        showScreen('landing', null, false);
      }
    }
  }

  window.addEventListener('hashchange', syncViewWithHash);

  // [REQ-G00-3] 링크 및 방 코드 자동 파싱
  function parseMeetingIdFromInput(inputStr) {
    if (!inputStr) return null;
    let s = inputStr.trim();
    // 1. URL 형태 매칭: /room/:id 또는 /m/:id
    const urlMatch = s.match(/(?:room|m)\/([a-zA-Z0-9_\-]+)/i);
    if (urlMatch && urlMatch[1]) {
      return urlMatch[1];
    }
    // 2. 쿼리스트링이나 해시 제거
    s = s.split('?')[0].split('#')[0];
    // 3. 단축 코드 / ID 매칭 (영문, 숫자, 대시, 언더스코어 4~32자)
    const codeMatch = s.match(/([a-zA-Z0-9_\-]{6,32})/);
    if (codeMatch) {
      return codeMatch[1];
    }
    return null;
  }

  // [REQ-G00-4] 클립보드 링크 자동 감지
  async function checkClipboardForMeetingLink() {
    if (!navigator.clipboard || !navigator.clipboard.readText) return;
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      const parsedId = parseMeetingIdFromInput(text);
      if (parsedId && (text.includes('/m/') || text.includes('/room/') || text.includes('allmeet'))) {
        if (clipboardDetectBanner && detectedLinkText && useClipboardLinkBtn) {
          detectedLinkText.textContent = text.trim();
          clipboardDetectBanner.style.display = 'block';
          useClipboardLinkBtn.onclick = () => {
            const guestNick = guestNicknameInput ? guestNicknameInput.value.trim() : '';
            if (!guestNick) {
              if (guestNicknameErrorMsg) guestNicknameErrorMsg.style.display = 'block';
              showToast('참여자 닉네임을 입력해 주세요.');
              if (guestNicknameInput) guestNicknameInput.focus();
              return;
            }
            if (guestNicknameErrorMsg) guestNicknameErrorMsg.style.display = 'none';
            localStorage.setItem('voter_name', guestNick);
            roomCodeInput.value = text.trim();
            if (joinPasswordInput && !joinPasswordInput.value.trim()) {
              joinPasswordInput.focus();
              showToast('모임 비밀번호를 입력해 주세요.');
            } else {
              executeJoinMeeting(parsedId, joinPasswordInput ? joinPasswordInput.value.trim() : '');
            }
          };
        }
      }
    } catch (e) {
      // 클립보드 읽기 권한 거부 시 무시
    }
  }

  async function executeJoinMeeting(meetingId, password) {
    if (!meetingId) {
      if (joinErrorMsg) {
        joinErrorMsg.textContent = '모임 링크를 입력해 주세요.';
        joinErrorMsg.style.display = 'block';
      }
      if (roomCodeInput) roomCodeInput.style.borderColor = 'var(--danger)';
      return;
    }

    if (!password) {
      if (joinPasswordErrorMsg) {
        joinPasswordErrorMsg.textContent = '모임 비밀번호를 입력해 주세요.';
        joinPasswordErrorMsg.style.display = 'block';
      }
      if (joinPasswordInput) {
        joinPasswordInput.style.borderColor = 'var(--danger)';
        joinPasswordInput.focus();
      }
      showToast('모임 비밀번호를 입력해 주세요.');
      return;
    }

    if (joinSubmitBtn) {
      joinSubmitBtn.disabled = true;
      joinSubmitBtn.innerHTML = '<span>⏳ 모임방 확인 중...</span>';
    }

    try {
      // 1. 모임방 실존 여부 확인
      const res = await fetch(`/api/meetings/${meetingId}`);
      const data = await res.json();

      if (!res.ok || !data.success || !data.meeting) {
        if (roomCodeInput) roomCodeInput.style.borderColor = 'var(--danger)';
        if (joinErrorMsg) {
          joinErrorMsg.textContent = '존재하지 않거나 마감된 모임방입니다. 링크를 다시 확인해 주세요.';
          joinErrorMsg.style.display = 'block';
        }
        showToast('존재하지 않거나 마감된 모임방입니다.');
        return;
      }

      if (roomCodeInput) roomCodeInput.style.borderColor = 'var(--secondary)';
      if (joinErrorMsg) joinErrorMsg.style.display = 'none';

      // 2. 비밀번호 일치 검증
      const verifyRes = await fetch(`/api/meetings/${meetingId}/verify_password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password })
      });
      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.verified) {
        if (joinPasswordInput) {
          joinPasswordInput.style.borderColor = 'var(--danger)';
          joinPasswordInput.focus();
        }
        if (joinPasswordErrorMsg) {
          joinPasswordErrorMsg.textContent = verifyData.error || '모임 비밀번호가 일치하지 않습니다.';
          joinPasswordErrorMsg.style.display = 'block';
        }
        showToast('❌ 모임 비밀번호가 일치하지 않습니다.');
        return;
      }

      if (joinPasswordInput) joinPasswordInput.style.borderColor = 'var(--secondary)';
      if (joinPasswordErrorMsg) joinPasswordErrorMsg.style.display = 'none';

      // 참여 인증 플래그 세션 저장
      localStorage.setItem(`allmeet_verified_${meetingId}`, 'true');

      // 참여자(guest) 권한으로 나의 모임 목록에 기록 (이미 주최자 토큰이 있으면 주최자로 유지)
      const existingHostToken = localStorage.getItem(`host_token_${meetingId}`);
      saveToRecentMeetings(meetingId, data.meeting.meeting_name, existingHostToken, existingHostToken ? 'host' : 'guest');

      showToast('모임방으로 이동합니다! 🚀');
      window.location.href = `/m/${meetingId}`;
    } catch (err) {
      if (roomCodeInput) roomCodeInput.style.borderColor = 'var(--danger)';
      if (joinErrorMsg) {
        joinErrorMsg.textContent = '모임방 연결 중 오류가 발생했습니다. 다시 시도해 주세요.';
        joinErrorMsg.style.display = 'block';
      }
      showToast('모임방 연결에 실패했습니다.');
    } finally {
      if (joinSubmitBtn) {
        joinSubmitBtn.disabled = false;
        joinSubmitBtn.innerHTML = '<span>🚀 바로 참여하기</span>';
      }
    }
  }

  if (joinMeetingForm) {
    joinMeetingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const guestNick = guestNicknameInput ? guestNicknameInput.value.trim() : '';
      if (!guestNick) {
        if (guestNicknameErrorMsg) guestNicknameErrorMsg.style.display = 'block';
        showToast('참여자 닉네임을 입력해 주세요.');
        if (guestNicknameInput) guestNicknameInput.focus();
        return;
      } else {
        if (guestNicknameErrorMsg) guestNicknameErrorMsg.style.display = 'none';
      }
      localStorage.setItem('voter_name', guestNick);

      const rawInput = roomCodeInput ? roomCodeInput.value : '';
      const parsedId = parseMeetingIdFromInput(rawInput);
      if (!parsedId) {
        if (joinErrorMsg) {
          joinErrorMsg.textContent = '모임 링크를 올바르게 입력해 주세요.';
          joinErrorMsg.style.display = 'block';
        }
        if (roomCodeInput) {
          roomCodeInput.style.borderColor = 'var(--danger)';
          roomCodeInput.focus();
        }
        return;
      }

      const rawPassword = joinPasswordInput ? joinPasswordInput.value.trim() : '';
      if (!rawPassword) {
        if (joinPasswordErrorMsg) {
          joinPasswordErrorMsg.textContent = '모임 비밀번호를 입력해 주세요.';
          joinPasswordErrorMsg.style.display = 'block';
        }
        if (joinPasswordInput) {
          joinPasswordInput.style.borderColor = 'var(--danger)';
          joinPasswordInput.focus();
        }
        showToast('모임 비밀번호를 입력해 주세요.');
        return;
      }

      executeJoinMeeting(parsedId, rawPassword);
    });
  }

  if (joinPasswordInput) {
    joinPasswordInput.addEventListener('input', () => {
      joinPasswordInput.style.borderColor = 'var(--border)';
      if (joinPasswordErrorMsg) joinPasswordErrorMsg.style.display = 'none';
    });
  }

  if (guestNicknameInput) {
    guestNicknameInput.value = '';
    guestNicknameInput.addEventListener('input', () => {
      if (guestNicknameErrorMsg) guestNicknameErrorMsg.style.display = 'none';
    });
  }

  if (hostNicknameInput) {
    hostNicknameInput.addEventListener('input', () => {
      if (hostValidationMsg) hostValidationMsg.style.display = 'none';
    });
  }

  if (roomCodeInput) {
    roomCodeInput.addEventListener('input', () => {
      roomCodeInput.style.borderColor = 'var(--border)';
      if (joinErrorMsg) joinErrorMsg.style.display = 'none';
    });
    roomCodeInput.addEventListener('focus', () => {
      checkClipboardForMeetingLink();
    });
  }

  // 초기화 실행
  updateKakaoUI();
  if (currentUser) {
    showScreen('main', 'my_meetings', false);
    renderRecentMeetings();
    if (justLoggedInFromKakao) {
      showToast(`💬 '${currentUser.nickname}'님, 카카오 로그인이 완료되었습니다!`);
    }
  } else {
    syncViewWithHash();
  }
  checkServerSession();
});