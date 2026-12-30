document.addEventListener('DOMContentLoaded', () => {
  // 1. 참여자 고유 ID 생성/조회
  let participantId = localStorage.getItem('allmeet_participant_id');
  if (!participantId) {
    participantId = 'user_' + Math.random().toString(36).substring(2, 10);
    localStorage.setItem('allmeet_participant_id', participantId);
  }

  // 2. 주최자 토큰 확인
  const urlParams = new URLSearchParams(window.location.search);
  const hostFromUrl = urlParams.get('host');
  if (hostFromUrl) {
    localStorage.setItem(`host_token_${MEETING_ID}`, hostFromUrl);
  }
  let hostToken = localStorage.getItem(`host_token_${MEETING_ID}`) || '';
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

  // UI 요소
  const loadingState = document.getElementById('loadingState');
  const errorState = document.getElementById('errorState');
  const mainContent = document.getElementById('mainContent');
  const meetingTitle = document.getElementById('meetingTitle');
  const roleBadgeContainer = document.getElementById('roleBadgeContainer');
  const confirmedBanner = document.getElementById('confirmedBanner');
  const confirmedPlaceText = document.getElementById('confirmedPlaceText');
  const confirmedTimeText = document.getElementById('confirmedTimeText');
  
  const mapPlaceCount = document.getElementById('mapPlaceCount');
  const mapCategoryFilter = document.getElementById('mapCategoryFilter');
  const fitMapBoundsBtn = document.getElementById('fitMapBoundsBtn');
  const openConfirmPlacesModalBtn = document.getElementById('openConfirmPlacesModalBtn');
  const confirmPlacesModal = document.getElementById('confirmPlacesModal');
  const confirmPlacesModalCloseX = document.getElementById('confirmPlacesModalCloseX');
  const confirmPlacesModalCancelBtn = document.getElementById('confirmPlacesModalCancelBtn');
  const confirmPlacesModalSubmitBtn = document.getElementById('confirmPlacesModalSubmitBtn');
  const confirmPlacesCheckList = document.getElementById('confirmPlacesCheckList');
  const confirmPlacesCheckCount = document.getElementById('confirmPlacesCheckCount');
  const confirmPlacesTabs = document.getElementById('confirmPlacesTabs');
  const urlInput = document.getElementById('urlInput');
  const parseUrlBtn = document.getElementById('parseUrlBtn');
  const urlStatusMsg = document.getElementById('urlStatusMsg');

  const addPlaceCard = document.getElementById('addPlaceCard');
  const addPlaceForm = document.getElementById('addPlaceForm');
  const placeNameInput = document.getElementById('placeNameInput');
  const categorySelect = document.getElementById('categorySelect');
  const toggleCustomCategoryBtn = document.getElementById('toggleCustomCategoryBtn');
  const customCategoryGroup = document.getElementById('customCategoryGroup');
  const customCategoryInput = document.getElementById('customCategoryInput');
  const addCategoryConfirmBtn = document.getElementById('addCategoryConfirmBtn');
  const placeMemoInput = document.getElementById('placeMemoInput');
  const placeLat = document.getElementById('placeLat');
  const placeLng = document.getElementById('placeLng');
  const placeSourceUrl = document.getElementById('placeSourceUrl');

  const categoryTabs = document.getElementById('categoryTabs');
  const emptyPlacesState = document.getElementById('emptyPlacesState');
  const emptyAddPlaceBtn = document.getElementById('emptyAddPlaceBtn');
  const placeList = document.getElementById('placeList');
  const placesCountBadge = document.getElementById('placesCountBadge');
  const voterCountBadge = document.getElementById('voterCountBadge');
  const copyShareBtn = document.getElementById('copyShareBtn');
  const copyKakaoInviteBtn = document.getElementById('copyKakaoInviteBtn');
  const copyConfirmedCardTopBtn = document.getElementById('copyConfirmedCardTopBtn');
  const copyConfirmedCardBtn = document.getElementById('copyConfirmedCardBtn');
  const goToSettlementBtn = document.getElementById('goToSettlementBtn');
  const toast = document.getElementById('toast');
  const retryBtn = document.getElementById('retryBtn');

  // 상단 화면 분리 탭 스위처 요소
  const tabBtnSchedule = document.getElementById('tabBtnSchedule');
  const tabScheduleBadge = document.getElementById('tabScheduleBadge');
  const tabScheduleFlowArrow = document.getElementById('tabScheduleFlowArrow');
  const viewSectionSchedule = document.getElementById('viewSectionSchedule');
  const tabBtnRecommend = document.getElementById('tabBtnRecommend');
  const tabBtnPlaces = document.getElementById('tabBtnPlaces');
  const tabBtnTimetable = document.getElementById('tabBtnTimetable');
  const tabPlacesCountBadge = document.getElementById('tabPlacesCountBadge');
  const tabTimetableBadge = document.getElementById('tabTimetableBadge');
  const viewSectionRecommend = document.getElementById('viewSectionRecommend');
  const viewSectionPlaces = document.getElementById('viewSectionPlaces');
  const viewSectionTimetable = document.getElementById('viewSectionTimetable');
  const timetableNotReadyAlert = document.getElementById('timetableNotReadyAlert');
  const jumpToPlacesBtn = document.getElementById('jumpToPlacesBtn');
  const jumpToRecommendBtn = document.getElementById('jumpToRecommendBtn');

  // 상단 주최자/참여자 역할 탭 스위처 및 권한 모달 요소
  const roleTabHostBtn = document.getElementById('roleTabHostBtn');
  const roleTabGuestBtn = document.getElementById('roleTabGuestBtn');
  const guestPreviewBanner = document.getElementById('guestPreviewBanner');
  const returnToHostViewBtn = document.getElementById('returnToHostViewBtn');
  const guestNoticeBanner = document.getElementById('guestNoticeBanner');
  const guestBannerNickSpan = document.getElementById('guestBannerNickSpan');
  const changeGuestNickBtn = document.getElementById('changeGuestNickBtn');

  // 참여자 닉네임 입력/수정 모달 요소
  const guestNicknameModal = document.getElementById('guestNicknameModal');
  const closeGuestNickModalBtn = document.getElementById('closeGuestNickModalBtn');
  const cancelGuestNickModalBtn = document.getElementById('cancelGuestNickModalBtn');
  const saveGuestNickModalBtn = document.getElementById('saveGuestNickModalBtn');
  const modalGuestNickInput = document.getElementById('modalGuestNickInput');
  const modalGuestNickError = document.getElementById('modalGuestNickError');

  // [REQ-G01] 비회원 게스트 입장 검증 모달 및 공유 요소
  const guestAuthModal = document.getElementById('guestAuthModal');
  const guestAuthPasswordInput = document.getElementById('guestAuthPasswordInput');
  const guestAuthNicknameInput = document.getElementById('guestAuthNicknameInput');
  const guestAuthError = document.getElementById('guestAuthError');
  const submitGuestAuthBtn = document.getElementById('submitGuestAuthBtn');
  const oneStopKakaoShareBtn = document.getElementById('oneStopKakaoShareBtn');
  const meetingPinBadge = document.getElementById('meetingPinBadge');
  const displayMeetingPinText = document.getElementById('displayMeetingPinText');
  const changeMeetingPinBtn = document.getElementById('changeMeetingPinBtn');

  if (changeMeetingPinBtn) {
    changeMeetingPinBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const currentPin = (currentMeeting && currentMeeting.password) ? currentMeeting.password : '1234';
      const newPin = prompt('새로운 참여 PIN 번호를 입력하세요 (예: 1234):', currentPin);
      if (newPin === null) return;
      const cleanPin = newPin.trim();
      if (!cleanPin) {
        alert('참여 PIN 번호를 입력해주세요.');
        return;
      }
      try {
        const token = hostToken || (currentMeeting && currentMeeting.host_token) || localStorage.getItem(`host_token_${MEETING_ID}`) || '';
        const res = await fetch(`/api/meetings/${MEETING_ID}/settings`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-Host-Token': token
          },
          body: JSON.stringify({
            host_token: token,
            password: cleanPin
          })
        });
        const d = await res.json();
        if (d.success) {
          if (currentMeeting) currentMeeting.password = d.password || cleanPin;
          if (displayMeetingPinText) displayMeetingPinText.textContent = d.password || cleanPin;
          showToast('참여 PIN 번호가 성공적으로 변경되었습니다!');
        } else {
          alert(d.message || 'PIN 변경에 실패했습니다.');
        }
      } catch (err) {
        console.error('PIN 변경 오류:', err);
        alert('서버 통신 중 오류가 발생했습니다.');
      }
    });
  }

  let pendingGuestNicknameCallback = null;
  let currentNicknameModalMode = 'guest'; // 'guest' | 'host'

  function openGuestNicknameModal(callback, mode = 'guest') {
    currentNicknameModalMode = mode;
    pendingGuestNicknameCallback = callback || null;
    const isHostTarget = (mode === 'host');
    const currentNick = isHostTarget 
      ? ((currentMeeting && currentMeeting.host_name) || localStorage.getItem('voter_name') || '').trim()
      : (localStorage.getItem('voter_name') || '').trim();

    const titleEl = document.getElementById('guestNickModalTitle');
    const descEl = document.getElementById('guestNickModalDesc');
    const labelEl = document.getElementById('guestNickModalLabel');

    if (titleEl) {
      titleEl.innerHTML = isHostTarget ? '👑 주최자 닉네임 설정' : '참여자 닉네임 설정';
    }
    if (descEl) {
      descEl.innerHTML = isHostTarget 
        ? '모임방 및 투표 현황에 표시될 <strong>주최자 닉네임</strong>을 입력해 주세요.'
        : '올밋 모임방에 오신 것을 환영합니다! 투표를 위해 사용할 <strong>닉네임</strong>을 입력해 주세요.<br><span style="font-size: 0.78rem; color: #DC2626; font-weight: 600;">* 닉네임은 필수입니다.</span>';
    }
    if (labelEl) {
      labelEl.textContent = isHostTarget ? '주최자 닉네임 *' : '내 닉네임 *';
    }

    if (modalGuestNickInput) {
      modalGuestNickInput.value = currentNick;
    }
    if (modalGuestNickError) {
      modalGuestNickError.style.display = 'none';
    }
    if (guestNicknameModal) {
      guestNicknameModal.style.display = 'flex';
      setTimeout(() => {
        if (modalGuestNickInput) {
          modalGuestNickInput.focus();
          modalGuestNickInput.select();
        }
      }, 50);
    }
  }

  function closeGuestNicknameModal() {
    if (guestNicknameModal) {
      guestNicknameModal.style.display = 'none';
    }
    pendingGuestNicknameCallback = null;
    currentNicknameModalMode = 'guest';
  }

  async function handleSaveGuestNickname() {
    const val = modalGuestNickInput ? modalGuestNickInput.value.trim() : '';
    if (!val) {
      if (modalGuestNickError) modalGuestNickError.style.display = 'block';
      if (modalGuestNickInput) modalGuestNickInput.focus();
      return;
    }
    localStorage.setItem('voter_name', val);
    closeGuestNicknameModal();

    if (currentNicknameModalMode === 'host') {
      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/host-nickname`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ host_name: val })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          if (currentMeeting) currentMeeting.host_name = val;
          renderUI(currentMeeting);
          showToast(`👑 주최자 닉네임이 "${val}"(으)로 설정되었습니다.`);
        } else {
          showToast(data.message || '닉네임 변경에 실패했습니다.');
        }
      } catch (err) {
        if (currentMeeting) currentMeeting.host_name = val;
        renderUI(currentMeeting);
        showToast(`주최자 닉네임이 "${val}"(으)로 저장되었습니다.`);
      }
    } else {
      showToast(`참여자 닉네임이 "${val}"(으)로 설정되었습니다.`);
      if (currentMeeting) {
        renderUI(currentMeeting);
      }
    }

    if (typeof pendingGuestNicknameCallback === 'function') {
      const cb = pendingGuestNicknameCallback;
      pendingGuestNicknameCallback = null;
      cb(val);
    }
  }

  if (closeGuestNickModalBtn) {
    closeGuestNickModalBtn.addEventListener('click', closeGuestNicknameModal);
  }
  if (cancelGuestNickModalBtn) {
    cancelGuestNickModalBtn.addEventListener('click', closeGuestNicknameModal);
  }
  if (saveGuestNickModalBtn) {
    saveGuestNickModalBtn.addEventListener('click', handleSaveGuestNickname);
  }
  if (modalGuestNickInput) {
    modalGuestNickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSaveGuestNickname();
      }
    });
    modalGuestNickInput.addEventListener('input', () => {
      if (modalGuestNickError) modalGuestNickError.style.display = 'none';
    });
  }
  if (changeGuestNickBtn) {
    changeGuestNickBtn.addEventListener('click', () => {
      openGuestNicknameModal();
    });
  }

  let activeRoleMode = null; // 'host' | 'guest'
  function isHostModeActive() {
    return activeRoleMode === 'host';
  }

  // 하단 전용 투표 섹션 요소
  const votingCard = document.getElementById('votingCard');
  const multiPollTabsWrap = document.getElementById('multiPollTabsWrap');
  const multiPollTabs = document.getElementById('multiPollTabs');
  const addNewPollBtn = document.getElementById('addNewPollBtn');
  const cardAddNewPollBtn = document.getElementById('cardAddNewPollBtn');
  const votingCardTitle = document.getElementById('votingCardTitle');
  const votingStatusBadge = document.getElementById('votingStatusBadge');
  const myVoteStatusBadge = document.getElementById('myVoteStatusBadge');
  const hostPollControls = document.getElementById('hostPollControls');
  const openPollModalBtn = document.getElementById('openPollModalBtn');
  const quickTogglePollStatusBtn = document.getElementById('quickTogglePollStatusBtn');
  const deleteCurrentPollBtn = document.getElementById('deleteCurrentPollBtn');
  const votingClosedBanner = document.getElementById('votingClosedBanner');
  const votingClosedReasonText = document.getElementById('votingClosedReasonText');
  const closedBannerReopenPollBtn = document.getElementById('closedBannerReopenPollBtn');
  const closedBannerDeletePollBtn = document.getElementById('closedBannerDeletePollBtn');
  const pollDeadlineContainer = document.getElementById('pollDeadlineContainer');
  const pollDeadlineTimeText = document.getElementById('pollDeadlineTimeText');
  const pollCountdownBadge = document.getElementById('pollCountdownBadge');
  const votingGuideText = document.getElementById('votingGuideText');

  // 4. 중복선택, 추가, 하나만 선택 탭 및 추가 패널 요소
  const tabModeSingle = document.getElementById('tabModeSingle');
  const tabModeMultiple = document.getElementById('tabModeMultiple');
  const tabModeAdd = document.getElementById('tabModeAdd');
  const pollAddOptionPanel = document.getElementById('pollAddOptionPanel');
  const quickAddCategoryBatchChips = document.getElementById('quickAddCategoryBatchChips');
  const quickAddPlaceSelect = document.getElementById('quickAddPlaceSelect');
  const quickAddPlaceBtn = document.getElementById('quickAddPlaceBtn');
  const quickAddCustomInput = document.getElementById('quickAddCustomInput');
  const quickAddCustomBtn = document.getElementById('quickAddCustomBtn');

  // 2. 카테고리 일괄 선택 영역 요소
  const categoryBatchSelectWrap = document.getElementById('categoryBatchSelectWrap');
  const categoryBatchChips = document.getElementById('categoryBatchChips');

  const votingCategoryTabs = document.getElementById('votingCategoryTabs');
  const votingOptionsList = document.getElementById('votingOptionsList');
  const submitVoteBtn = document.getElementById('submitVoteBtn');

  // [REQ-V01 & V02] 투표 결과 모달 및 투표 수정/삭제 통합 관리 모달 요소
  const viewPollResultBtn = document.getElementById('viewPollResultBtn');
  const manageVoteGroupBtn = document.getElementById('manageVoteGroupBtn');
  const pollResultModal = document.getElementById('pollResultModal');
  const closePollResultModalBtn = document.getElementById('closePollResultModalBtn');
  const confirmPollResultModalBtn = document.getElementById('confirmPollResultModalBtn');
  const pollResultWinnerBox = document.getElementById('pollResultWinnerBox');
  const pollResultWinnerTitle = document.getElementById('pollResultWinnerTitle');
  const pollResultWinnerMeta = document.getElementById('pollResultWinnerMeta');
  const pollResultItemsList = document.getElementById('pollResultItemsList');

  const voteManageModal = document.getElementById('voteManageModal');
  const closeVoteManageModalBtn = document.getElementById('closeVoteManageModalBtn');
  const cancelVoteManageModalBtn = document.getElementById('cancelVoteManageModalBtn');
  const cancelMyVoteActionBtn = document.getElementById('cancelMyVoteActionBtn');
  const hostManagePollSection = document.getElementById('hostManagePollSection');
  const hostEditPollActionBtn = document.getElementById('hostEditPollActionBtn');
  const hostToggleClosePollActionBtn = document.getElementById('hostToggleClosePollActionBtn');
  const hostToggleClosePollText = document.getElementById('hostToggleClosePollText');
  const hostDeletePollActionBtn = document.getElementById('hostDeletePollActionBtn');

  // [REQ-4] 후보 장소 카테고리 좌우 이동 스크롤 버튼
  const catScrollLeftBtn = document.getElementById('catScrollLeftBtn');
  const catScrollRightBtn = document.getElementById('catScrollRightBtn');

  // 주최자 투표 내용 직접 만들기 모달 요소
  const pollConfigModal = document.getElementById('pollConfigModal');
  const pollModalHeading = document.getElementById('pollModalHeading');
  const modalPollId = document.getElementById('modalPollId');
  const closePollModalBtn = document.getElementById('closePollModalBtn');
  const cancelPollModalBtn = document.getElementById('cancelPollModalBtn');
  const pollTitleInput = document.getElementById('pollTitleInput');
  const pollDescInput = document.getElementById('pollDescInput');
  const modalCategoryBatchChips = document.getElementById('modalCategoryBatchChips');
  const pollDeadlineInput = document.getElementById('pollDeadlineInput');
  const clearDeadlineBtn = document.getElementById('clearDeadlineBtn');
  const deadlinePresetBtns = document.querySelectorAll('.deadline-preset-btn');
  const pollSelectAllBtn = document.getElementById('pollSelectAllBtn');
  const pollDeselectAllBtn = document.getElementById('pollDeselectAllBtn');
  const pollCandidatesPickerList = document.getElementById('pollCandidatesPickerList');
  const modalCustomOptionInput = document.getElementById('modalCustomOptionInput');
  const modalAddCustomOptionBtn = document.getElementById('modalAddCustomOptionBtn');
  const modalCustomOptionsList = document.getElementById('modalCustomOptionsList');
  const pollIsClosedCheck = document.getElementById('pollIsClosedCheck');
  const savePollConfigBtn = document.getElementById('savePollConfigBtn');
  const modalDeletePollBtn = document.getElementById('modalDeletePollBtn');

  // 하단 확정된 시간표 카드 요소 (전체 모임원)
  const confirmedTimetableCard = document.getElementById('confirmedTimetableCard');
  const confirmedTimetableList = document.getElementById('confirmedTimetableList');
  const reopenConfirmBtn = document.getElementById('reopenConfirmBtn');
  const hostReopenConfirmBtnWrap = document.getElementById('hostReopenConfirmBtnWrap');
  const editConfirmedTimetableBtn = document.getElementById('editConfirmedTimetableBtn');
  const cancelTimetableEditBtn = document.getElementById('cancelTimetableEditBtn');
  const cancelConfirmFromEditBtn = document.getElementById('cancelConfirmFromEditBtn');
  let isEditingConfirmedTimetable = false;

  // 하단 시간표 확정 빌더 요소 (주최자 전용)
  const confirmCard = document.getElementById('confirmCard');
  const confirmFormGroup = document.getElementById('confirmFormGroup');
  const timetableBuilderList = document.getElementById('timetableBuilderList');
  const addTimetableRowBtn = document.getElementById('addTimetableRowBtn');
  const executeConfirmBtn = document.getElementById('executeConfirmBtn');

  // 모달 요소: 유형 변경
  const categoryModal = document.getElementById('categoryModal');
  const modalPlaceName = document.getElementById('modalPlaceName');
  const modalCategorySelect = document.getElementById('modalCategorySelect');
  const modalCustomCategoryInput = document.getElementById('modalCustomCategoryInput');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalSaveBtn = document.getElementById('modalSaveBtn');

  // 모달 요소: 세부 정보(메모) 수정
  const memoModal = document.getElementById('memoModal');
  const memoModalPlaceName = document.getElementById('memoModalPlaceName');
  const memoModalTextarea = document.getElementById('memoModalTextarea');
  const memoModalCloseBtn = document.getElementById('memoModalCloseBtn');
  const memoModalSaveBtn = document.getElementById('memoModalSaveBtn');
  let editingMemoPlaceId = null;

  // 유형 관리 모달 요소
  const manageCategoriesBtn = document.getElementById('manageCategoriesBtn');
  const manageCategoriesFromFormBtn = document.getElementById('manageCategoriesFromFormBtn');
  const categoryManageModal = document.getElementById('categoryManageModal');
  const catManageCloseIconBtn = document.getElementById('catManageCloseIconBtn');
  const catManageDoneBtn = document.getElementById('catManageDoneBtn');
  const categoryManageList = document.getElementById('categoryManageList');
  const newCategoryInput = document.getElementById('newCategoryInput');
  const newCategoryColorInput = document.getElementById('newCategoryColorInput');
  const addNewCategoryBtn = document.getElementById('addNewCategoryBtn');

  // 후보 장소 전체 정보 수정 모달 요소
  const placeEditModal = document.getElementById('placeEditModal');
  const closePlaceEditModalBtn = document.getElementById('closePlaceEditModalBtn');
  const cancelPlaceEditBtn = document.getElementById('cancelPlaceEditBtn');
  const savePlaceEditBtn = document.getElementById('savePlaceEditBtn');
  const editPlaceIdInput = document.getElementById('editPlaceIdInput');
  const editPlaceNameInput = document.getElementById('editPlaceNameInput');
  const editPlaceCategorySelect = document.getElementById('editPlaceCategorySelect');
  const editPlaceMemoInput = document.getElementById('editPlaceMemoInput');
  const editPlaceUrlInput = document.getElementById('editPlaceUrlInput');

  // 직접 투표 만들기 안내 배너 버튼
  const directCreatePollGuideBtn = document.getElementById('directCreatePollGuideBtn');
  const createFirstPollBtn = document.getElementById('createFirstPollBtn');

  // 모임 제목 편집 모달 요소
  const openTitleEditBtn = document.getElementById('openTitleEditBtn');
  const openFullTitleEditBtn = document.getElementById('openFullTitleEditBtn');
  const headerEmojiBadge = document.getElementById('headerEmojiBadge');
  const titleEditModal = document.getElementById('titleEditModal');
  const titleEditCloseIconBtn = document.getElementById('titleEditCloseIconBtn');
  const titleEditCancelBtn = document.getElementById('titleEditCancelBtn');
  const titleEditSaveBtn = document.getElementById('titleEditSaveBtn');
  const editMeetingTitleInput = document.getElementById('editMeetingTitleInput');
  const modalTitleEmojiChips = document.querySelectorAll('#modalTitleEmojiChips .title-emoji-chip');

  // 모임 일시 편집 모달 요소
  const openTimeEditBtn = document.getElementById('openTimeEditBtn');
  const meetingTimeSub = document.getElementById('meetingTimeSub');
  const timeEditModal = document.getElementById('timeEditModal');
  const timeEditCloseIconBtn = document.getElementById('timeEditCloseIconBtn');
  const timeEditCancelBtn = document.getElementById('timeEditCancelBtn');
  const timeEditSaveBtn = document.getElementById('timeEditSaveBtn');
  const timeEditClearBtn = document.getElementById('timeEditClearBtn');
  const timeEditSchedulePollBtn = document.getElementById('timeEditSchedulePollBtn');
  const editMeetingTimeInput = document.getElementById('editMeetingTimeInput');
  const editMeetingDatePicker = document.getElementById('editMeetingDatePicker');
  const editMeetingTimePicker = document.getElementById('editMeetingTimePicker');
  const timePresetBtns = document.querySelectorAll('.time-preset-btn');

  // 상단 인룸 이모티콘 선택 바 요소
  const inMeetingEmojiSelector = document.getElementById('inMeetingEmojiSelector');
  const toggleInMeetingEmojiBtn = document.getElementById('toggleInMeetingEmojiBtn');
  const inMeetingEmojiChipsContainer = document.getElementById('inMeetingEmojiChips');
  const inMeetingEmojiChips = document.querySelectorAll('#inMeetingEmojiChips .title-emoji-chip');
  const inMeetingClearEmojiBtn = document.getElementById('inMeetingClearEmojiBtn');
  const currentEmojiDisplayNotice = document.getElementById('currentEmojiDisplayNotice');
  const customCatPresetChips = document.querySelectorAll('#customCatPresetChips .title-emoji-chip');
  const catPresetEmojiChips = document.querySelectorAll('#catPresetEmojiChips .title-emoji-chip');

  const EMOJI_PREFIX_REGEX = /^(\p{Emoji_Presentation}|\p{Extended_Pictographic}|[\u200d\uFE0F\uFE0E])+\s*/u;

  let currentMeeting = null;
  let activeCategory = 'ALL';
  let activeVotingCategory = 'ALL';
  let activePollId = null;
  let currentPollMode = 'single'; // 'single' | 'multiple' | 'add'
  let modalCustomOptions = []; // 투표 모달 내 직접 추가 선택지 목록
  let editingPlaceId = null;
  let selectedVotePlaceId = null;
  let selectedVotePlaceIds = new Set();
  let lastLoadedPollId = null;
  let lastLoadedMyVotesJson = '';
  let timetableRows = [];
  let currentViewMode = (window.location.hash === '#schedule') ? 'schedule' : ((window.location.hash === '#places') ? 'places' : ((window.location.hash === '#timetable') ? 'timetable' : 'recommend'));

  // 카테고리별 고유 색상 및 테마 매핑
  const CATEGORY_COLOR_MAP = {
    '🍽️ 식사': { bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5', pin: '#EF4444' },
    '🍽️ 식당': { bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5', pin: '#EF4444' },
    '🍽️ 회식': { bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5', pin: '#EF4444' },
    '☕ 카페': { bg: '#FEF3C7', text: '#B45309', border: '#FCD34D', pin: '#D97706' },
    '🍻 술집': { bg: '#EDE9FE', text: '#6D28D9', border: '#C4B5FD', pin: '#8B5CF6' },
    '🍻 주점': { bg: '#EDE9FE', text: '#6D28D9', border: '#C4B5FD', pin: '#8B5CF6' },
    '🍻 술자리': { bg: '#EDE9FE', text: '#6D28D9', border: '#C4B5FD', pin: '#8B5CF6' },
    '🍖 고기집': { bg: '#FFE4E6', text: '#BE123C', border: '#FDA4AF', pin: '#E11D48' },
    '🍣 일식': { bg: '#FFEDD5', text: '#C2410C', border: '#FDBA74', pin: '#EA580C' },
    '🍕 양식': { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A', pin: '#F59E0B' },
    '🍜 중식': { bg: '#FEE2E2', text: '#DC2626', border: '#FCA5A5', pin: '#EF4444' },
    '🎳 볼링장': { bg: '#CCFBF1', text: '#0F766E', border: '#5EEAD4', pin: '#0D9488' },
    '🎤 노래방': { bg: '#FCE7F3', text: '#BE185D', border: '#F472B6', pin: '#DB2777' },
    '🎲 보드게임': { bg: '#DBEAFE', text: '#1D4ED8', border: '#93C5FD', pin: '#3B82F6' },
    '🎮 PC방': { bg: '#E0E7FF', text: '#4338CA', border: '#A5B4FC', pin: '#6366F1' },
    '🎮 게임': { bg: '#E0E7FF', text: '#4338CA', border: '#818CF8', pin: '#6366F1' },
    '🎬 영화관': { bg: '#F3E8FF', text: '#7E22CE', border: '#D8B4FE', pin: '#9333EA' },
    '🏨 파티룸': { bg: '#CFFAFE', text: '#0E7490', border: '#67E8F9', pin: '#06B6D4' },
    '🏨 숙소': { bg: '#CCFBF1', text: '#0F766E', border: '#5EEAD4', pin: '#0D9488' },
    '📚 스터디룸': { bg: '#ECFCCB', text: '#4D7C0F', border: '#BEF264', pin: '#65A30D' },
    '📚 스터디': { bg: '#ECFCCB', text: '#4D7C0F', border: '#A3E635', pin: '#84CC16' },
    '🏃 액티비티': { bg: '#D1FAE5', text: '#047857', border: '#6EE7B7', pin: '#10B981' },
    '🎯 놀거리': { bg: '#D1FAE5', text: '#047857', border: '#6EE7B7', pin: '#10B981' },
    '🌳 공원/야외': { bg: '#DCFCE7', text: '#15803D', border: '#86EFAC', pin: '#16A34A' },
    '🎉 파티': { bg: '#FCE7F3', text: '#BE185D', border: '#F472B6', pin: '#EC4899' },
    '🎂 생일': { bg: '#FDF4FF', text: '#A21CAF', border: '#F0ABFC', pin: '#D946EF' },
    '✈️ 여행': { bg: '#E0F2FE', text: '#0369A1', border: '#7DD3FC', pin: '#0284C7' },
    '💼 미팅': { bg: '#F1F5F9', text: '#334155', border: '#94A3B8', pin: '#475569' },
    '🔥 번개': { bg: '#FFEDD5', text: '#C2410C', border: '#FB923C', pin: '#F97316' },
    '기타': { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1', pin: '#64748B' }
  };

  const PALETTE_FALLBACKS = [
    { bg: '#FCE7F3', text: '#BE185D', border: '#F472B6', pin: '#EC4899' },
    { bg: '#E0E7FF', text: '#4338CA', border: '#818CF8', pin: '#6366F1' },
    { bg: '#FEF9C3', text: '#A16207', border: '#FDE047', pin: '#EAB308' },
    { bg: '#FFEDD5', text: '#C2410C', border: '#FB923C', pin: '#F97316' },
    { bg: '#ECFCCB', text: '#4D7C0F', border: '#A3E635', pin: '#84CC16' }
  ];

  function hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string') return `rgba(99, 102, 241, ${alpha})`;
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    if (c.length !== 6) return `rgba(99, 102, 241, ${alpha})`;
    const num = parseInt(c, 16);
    return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
  }

  function getCategoryPinColor(cat) {
    if (currentMeeting && currentMeeting.category_colors && currentMeeting.category_colors[cat]) {
      return currentMeeting.category_colors[cat];
    }
    if (CATEGORY_COLOR_MAP[cat] && CATEGORY_COLOR_MAP[cat].pin) {
      return CATEGORY_COLOR_MAP[cat].pin;
    }
    let hash = 0;
    for (let i = 0; i < (cat || '').length; i++) {
      hash = cat.charCodeAt(i) + ((hash << 5) - hash);
    }
    const idx = Math.abs(hash) % PALETTE_FALLBACKS.length;
    return PALETTE_FALLBACKS[idx].pin;
  }

  function getCategoryTheme(cat) {
    const pinColor = getCategoryPinColor(cat);
    if (currentMeeting && currentMeeting.category_colors && currentMeeting.category_colors[cat]) {
      return {
        pin: pinColor,
        bg: hexToRgba(pinColor, 0.12),
        text: pinColor,
        border: hexToRgba(pinColor, 0.4)
      };
    }
    if (CATEGORY_COLOR_MAP[cat]) return CATEGORY_COLOR_MAP[cat];
    let hash = 0;
    for (let i = 0; i < (cat || '').length; i++) {
      hash = cat.charCodeAt(i) + ((hash << 5) - hash);
    }
    const idx = Math.abs(hash) % PALETTE_FALLBACKS.length;
    return PALETTE_FALLBACKS[idx];
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  // --- 화면 분리 탭 전환 로직 (일정 조율 vs 장소 추천 vs 후보 장소 & 투표 vs 최종 모임 시간표 확정) ---
  function switchViewMode(mode) {
    currentViewMode = mode;

    if (tabBtnSchedule) {
      tabBtnSchedule.classList.toggle('active', mode === 'schedule');
      tabBtnSchedule.setAttribute('aria-selected', mode === 'schedule' ? 'true' : 'false');
    }
    if (tabBtnPlaces) {
      tabBtnPlaces.classList.toggle('active', mode === 'places');
      tabBtnPlaces.setAttribute('aria-selected', mode === 'places' ? 'true' : 'false');
    }
    if (tabBtnRecommend) {
      tabBtnRecommend.classList.toggle('active', mode === 'recommend');
      tabBtnRecommend.setAttribute('aria-selected', mode === 'recommend' ? 'true' : 'false');
    }
    if (tabBtnTimetable) {
      tabBtnTimetable.classList.toggle('active', mode === 'timetable');
      tabBtnTimetable.setAttribute('aria-selected', mode === 'timetable' ? 'true' : 'false');
    }

    if (viewSectionSchedule) viewSectionSchedule.style.display = (mode === 'schedule') ? 'flex' : 'none';
    if (viewSectionPlaces) viewSectionPlaces.style.display = (mode === 'places') ? 'flex' : 'none';
    if (viewSectionRecommend) viewSectionRecommend.style.display = (mode === 'recommend') ? 'flex' : 'none';
    if (viewSectionTimetable) viewSectionTimetable.style.display = (mode === 'timetable') ? 'flex' : 'none';

    if (mode === 'schedule') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // 탭 전환 시 카카오맵 크기 재계산 (화면 깨짐 및 빈 영역 방지) 및 등록된 장소들 중심으로 자동 줌인
    if (mode === 'places') {
      setTimeout(() => {
        relayoutMap();
        if (typeof fitMapToPlaces === 'function') {
          fitMapToPlaces();
        }
      }, 150);
      setTimeout(() => {
        if (typeof fitMapToPlaces === 'function') {
          fitMapToPlaces();
        }
      }, 350);
    }
  }

  if (tabBtnSchedule) {
    tabBtnSchedule.addEventListener('click', () => {
      switchViewMode('schedule');
      window.location.hash = 'schedule';
      if (typeof loadDatePollData === 'function') {
        loadDatePollData();
      }
    });
  }

  if (tabBtnRecommend) {
    tabBtnRecommend.addEventListener('click', () => {
      switchViewMode('recommend');
      window.location.hash = 'recommend';
    });
  }
  if (tabBtnPlaces) {
    tabBtnPlaces.addEventListener('click', () => {
      switchViewMode('places');
      window.location.hash = 'places';
    });
  }
  if (tabBtnTimetable) {
    tabBtnTimetable.addEventListener('click', () => {
      switchViewMode('timetable');
      window.location.hash = 'timetable';
    });
  }
  if (jumpToPlacesBtn) {
    jumpToPlacesBtn.addEventListener('click', () => {
      switchViewMode('places');
      window.location.hash = 'places';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  if (jumpToRecommendBtn) {
    jumpToRecommendBtn.addEventListener('click', () => {
      switchViewMode('recommend');
      window.location.hash = 'recommend';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ==========================================
  // 일정 조율 (Date Poll) 매니저
  // ==========================================
  let datePollData = null;
  let mySelectedSlots = new Set();
  let currentScheduleSubTab = 'input'; // 'input' | 'heatmap'

  const scheduleStatusBadge = document.getElementById('scheduleStatusBadge');
  const scheduleParticipantCountBadge = document.getElementById('scheduleParticipantCountBadge');
  const scheduleBannerDesc = document.getElementById('scheduleBannerDesc');
  const scheduleConfirmedBox = document.getElementById('scheduleConfirmedBox');
  const scheduleConfirmedText = document.getElementById('scheduleConfirmedText');
  const scheduleRecommendationsList = document.getElementById('scheduleRecommendationsList');
  const hostDirectConfirmWrap = document.getElementById('hostDirectConfirmWrap');
  const toggleDirectConfirmBtn = document.getElementById('toggleDirectConfirmBtn');
  const hostDirectConfirmForm = document.getElementById('hostDirectConfirmForm');
  const directConfirmInput = document.getElementById('directConfirmInput');
  const submitDirectConfirmBtn = document.getElementById('submitDirectConfirmBtn');
  const hostCancelConfirmWrap = document.getElementById('hostCancelConfirmWrap');
  const cancelScheduleConfirmBtn = document.getElementById('cancelScheduleConfirmBtn');
  const topCancelScheduleConfirmBtn = document.getElementById('topCancelScheduleConfirmBtn');

  const scheduleSubTabsContainer = document.getElementById('scheduleSubTabsContainer');
  const scheduleSubTabInputBtn = document.getElementById('scheduleSubTabInputBtn');
  const scheduleSubTabHeatmapBtn = document.getElementById('scheduleSubTabHeatmapBtn');
  const scheduleSubTabConfigBtn = document.getElementById('scheduleSubTabConfigBtn');
  const scheduleInputSubView = document.getElementById('scheduleInputSubView');
  const scheduleHeatmapSubView = document.getElementById('scheduleHeatmapSubView');
  const scheduleConfigSubView = document.getElementById('scheduleConfigSubView');

  // 체크 가능 일정 설정 (주최자 전용 서브탭) UI 요소 및 상태
  const configSelectedDatesChips = document.getElementById('configSelectedDatesChips');
  const configSelectedDatesCount = document.getElementById('configSelectedDatesCount');
  const configCalMonthLabel = document.getElementById('configCalMonthLabel');
  const configCalDaysGrid = document.getElementById('configCalDaysGrid');
  const configCalPrevMonthBtn = document.getElementById('configCalPrevMonthBtn');
  const configCalNextMonthBtn = document.getElementById('configCalNextMonthBtn');
  const configCustomDateInput = document.getElementById('configCustomDateInput');
  const configAddCustomDateBtn = document.getElementById('configAddCustomDateBtn');
  const configTimeStartSelect = document.getElementById('configTimeStartSelect');
  const configTimeEndSelect = document.getElementById('configTimeEndSelect');
  const configInterval60Btn = document.getElementById('configInterval60Btn');
  const configInterval30Btn = document.getElementById('configInterval30Btn');
  const saveDatePollConfigBtn = document.getElementById('saveDatePollConfigBtn');

  let configCandidateDates = [];
  let configInterval = 60;
  let configCalYear = new Date().getFullYear();
  let configCalMonth = new Date().getMonth();

  const scheduleNicknameInput = document.getElementById('scheduleNicknameInput');
  const schedulePinInput = document.getElementById('schedulePinInput');
  const mySelectedSlotsCountBadge = document.getElementById('mySelectedSlotsCountBadge');
  const scheduleMatrixGridWrapper = document.getElementById('scheduleMatrixGridWrapper');
  const submitScheduleResponseBtn = document.getElementById('submitScheduleResponseBtn');

  const scheduleHeatmapGridWrapper = document.getElementById('scheduleHeatmapGridWrapper');
  const heatmapSlotDetailBox = document.getElementById('heatmapSlotDetailBox');
  const heatmapSlotDetailTime = document.getElementById('heatmapSlotDetailTime');
  const heatmapSlotDetailCount = document.getElementById('heatmapSlotDetailCount');
  const heatmapSlotAvailList = document.getElementById('heatmapSlotAvailList');
  const heatmapSlotUnavailList = document.getElementById('heatmapSlotUnavailList');

  const scheduleRespondentsCount = document.getElementById('scheduleRespondentsCount');
  const scheduleRespondentsPercent = document.getElementById('scheduleRespondentsPercent');
  const scheduleRespondentsList = document.getElementById('scheduleRespondentsList');

  // 서브탭 전환 함수 (내 가능 시간 입력 vs 전체 응답 현황 vs 체크 가능 일정 설정)
  function switchScheduleSubTab(tabName) {
    currentScheduleSubTab = tabName;
    const subtabs = [
      { name: 'input', btn: scheduleSubTabInputBtn, view: scheduleInputSubView },
      { name: 'heatmap', btn: scheduleSubTabHeatmapBtn, view: scheduleHeatmapSubView },
      { name: 'config', btn: scheduleSubTabConfigBtn, view: scheduleConfigSubView }
    ];

    subtabs.forEach(item => {
      if (!item.btn) return;
      const isActive = item.name === tabName;
      if (isActive) {
        item.btn.style.background = '#FFFFFF';
        item.btn.style.color = '#191F28';
        item.btn.style.fontWeight = '800';
        item.btn.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)';
      } else {
        item.btn.style.background = 'transparent';
        item.btn.style.color = '#8B95A1';
        item.btn.style.fontWeight = '700';
        item.btn.style.boxShadow = 'none';
      }
      if (item.view) {
        item.view.style.display = isActive ? 'block' : 'none';
      }
    });

    if (tabName === 'config') {
      initDatePollConfigView();
    }
  }

  if (scheduleSubTabInputBtn) {
    scheduleSubTabInputBtn.addEventListener('click', () => switchScheduleSubTab('input'));
  }
  if (scheduleSubTabHeatmapBtn) {
    scheduleSubTabHeatmapBtn.addEventListener('click', () => switchScheduleSubTab('heatmap'));
  }
  if (scheduleSubTabConfigBtn) {
    scheduleSubTabConfigBtn.addEventListener('click', () => switchScheduleSubTab('config'));
  }

  // 후보 일정 설정 뷰 초기화
  function initDatePollConfigView() {
    if (datePollData && Array.isArray(datePollData.candidate_dates) && datePollData.candidate_dates.length > 0) {
      configCandidateDates = [...datePollData.candidate_dates];
    } else if (currentMeeting && currentMeeting.date_poll && Array.isArray(currentMeeting.date_poll.candidate_dates) && currentMeeting.date_poll.candidate_dates.length > 0) {
      configCandidateDates = [...currentMeeting.date_poll.candidate_dates];
    } else if (configCandidateDates.length === 0) {
      // 기본 7일 후보 날짜 생성
      const today = new Date();
      configCandidateDates = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dt = String(d.getDate()).padStart(2, '0');
        configCandidateDates.push(`${y}-${m}-${dt}`);
      }
    }

    const curStart = (datePollData && datePollData.time_range_start) || (currentMeeting?.date_poll?.time_range_start) || '11:00';
    const curEnd = (datePollData && datePollData.time_range_end) || (currentMeeting?.date_poll?.time_range_end) || '23:00';
    configInterval = (datePollData && datePollData.slot_interval_minutes) || (currentMeeting?.date_poll?.slot_interval_minutes) || 60;

    // 시작/종료 시간 옵션 채우기 함수 (30분 / 60분 간격 동적 지원)
    populateConfigTimeSelects(configInterval);

    updateConfigIntervalBtnStyles();

    // 첫 번째 후보 날짜를 기준으로 달력 연/월 설정
    if (configCandidateDates.length > 0) {
      const parts = configCandidateDates[0].split('-').map(Number);
      if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        configCalYear = parts[0];
        configCalMonth = parts[1] - 1;
      }
    }

    renderConfigChips();
    renderConfigCalendar();
  }

  function populateConfigTimeSelects(interval = configInterval) {
    if (!configTimeStartSelect || !configTimeEndSelect) return;
    const curStart = configTimeStartSelect.value || (currentMeeting?.date_poll?.time_range_start || '11:00');
    const curEnd = configTimeEndSelect.value || (currentMeeting?.date_poll?.time_range_end || '23:00');

    const step = interval === 30 ? 30 : 60;

    configTimeStartSelect.innerHTML = '';
    for (let m = 0; m < 24 * 60; m += step) {
      const h = Math.floor(m / 60);
      const min = m % 60;
      const tStr = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      const ampm = h < 12 ? '오전' : '오후';
      const displayH = h % 12 === 0 ? 12 : h % 12;
      const displayMin = min > 0 ? ` ${min}분` : '';
      const opt = document.createElement('option');
      opt.value = tStr;
      opt.textContent = `${tStr} (${ampm} ${displayH}시${displayMin})`;
      configTimeStartSelect.appendChild(opt);
    }
    if ([...configTimeStartSelect.options].some(o => o.value === curStart)) {
      configTimeStartSelect.value = curStart;
    } else {
      configTimeStartSelect.value = '11:00';
    }

    configTimeEndSelect.innerHTML = '';
    for (let m = step; m <= 24 * 60; m += step) {
      const h = Math.floor(m / 60);
      const min = m % 60;
      const tStr = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      const ampm = h < 12 ? '오전' : (h === 24 ? '자정' : '오후');
      const displayH = h % 12 === 0 ? 12 : h % 12;
      const displayMin = min > 0 ? ` ${min}분` : '';
      const opt = document.createElement('option');
      opt.value = tStr;
      opt.textContent = `${tStr} (${ampm} ${displayH}시${displayMin})`;
      configTimeEndSelect.appendChild(opt);
    }
    if ([...configTimeEndSelect.options].some(o => o.value === curEnd)) {
      configTimeEndSelect.value = curEnd;
    } else {
      configTimeEndSelect.value = '23:00';
    }
  }

  function updateConfigIntervalBtnStyles() {
    if (!configInterval60Btn || !configInterval30Btn) return;
    if (configInterval === 60) {
      configInterval60Btn.style.background = '#EEF2FF';
      configInterval60Btn.style.color = '#4F46E5';
      configInterval60Btn.style.borderColor = '#4F46E5';
      configInterval60Btn.style.borderWidth = '1.5px';

      configInterval30Btn.style.background = '#FFFFFF';
      configInterval30Btn.style.color = '#64748B';
      configInterval30Btn.style.borderColor = '#CBD5E1';
      configInterval30Btn.style.borderWidth = '1px';
    } else {
      configInterval30Btn.style.background = '#EEF2FF';
      configInterval30Btn.style.color = '#4F46E5';
      configInterval30Btn.style.borderColor = '#4F46E5';
      configInterval30Btn.style.borderWidth = '1.5px';

      configInterval60Btn.style.background = '#FFFFFF';
      configInterval60Btn.style.color = '#64748B';
      configInterval60Btn.style.borderColor = '#CBD5E1';
      configInterval60Btn.style.borderWidth = '1px';
    }
  }

  if (configInterval60Btn && configInterval30Btn) {
    configInterval60Btn.addEventListener('click', () => {
      configInterval = 60;
      updateConfigIntervalBtnStyles();
      populateConfigTimeSelects(60);
    });
    configInterval30Btn.addEventListener('click', () => {
      configInterval = 30;
      updateConfigIntervalBtnStyles();
      populateConfigTimeSelects(30);
    });
  }

  function renderConfigChips() {
    if (!configSelectedDatesChips) return;
    configSelectedDatesChips.innerHTML = '';
    configCandidateDates.sort();

    if (configSelectedDatesCount) {
      configSelectedDatesCount.textContent = configCandidateDates.length;
    }

    if (configCandidateDates.length === 0) {
      configSelectedDatesChips.innerHTML = `<span style="font-size: 0.74rem; color: #94A3B8; padding: 4px 6px;">선택된 날짜가 없습니다. 아래 달력에서 날짜를 터치해 추가하세요.</span>`;
      return;
    }

    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];

    configCandidateDates.forEach(dStr => {
      const dt = new Date(dStr + 'T00:00:00');
      const dayName = dayNames[dt.getDay()];
      const m = dt.getMonth() + 1;
      const d = dt.getDate();

      const chip = document.createElement('span');
      chip.style.display = 'inline-flex';
      chip.style.alignItems = 'center';
      chip.style.gap = '5px';
      chip.style.background = '#EEF2FF';
      chip.style.color = '#4338CA';
      chip.style.fontSize = '0.74rem';
      chip.style.fontWeight = '800';
      chip.style.padding = '3px 8px';
      chip.style.borderRadius = '14px';
      chip.style.border = '1px solid #C7D2FE';

      chip.innerHTML = `
        <span>${m}/${d}(${dayName})</span>
        <button type="button" style="background: none; border: none; cursor: pointer; color: #6366F1; font-weight: 800; font-size: 0.78rem; padding: 0; line-height: 1;" title="삭제">✕</button>
      `;

      chip.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        configCandidateDates = configCandidateDates.filter(x => x !== dStr);
        renderConfigChips();
        renderConfigCalendar();
      });

      configSelectedDatesChips.appendChild(chip);
    });
  }

  function renderConfigCalendar() {
    if (!configCalDaysGrid || !configCalMonthLabel) return;
    configCalMonthLabel.textContent = `${configCalYear}년 ${configCalMonth + 1}월`;
    configCalDaysGrid.innerHTML = '';

    const firstDay = new Date(configCalYear, configCalMonth, 1).getDay();
    const daysInMonth = new Date(configCalYear, configCalMonth + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      const emptyDiv = document.createElement('div');
      emptyDiv.style.height = '32px';
      configCalDaysGrid.appendChild(emptyDiv);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const mStr = String(configCalMonth + 1).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      const fullDateStr = `${configCalYear}-${mStr}-${dStr}`;

      const dayOfWeek = new Date(configCalYear, configCalMonth, day).getDay();
      const isSelected = configCandidateDates.includes(fullDateStr);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.height = '36px';
      btn.style.fontSize = '0.82rem';
      btn.style.borderRadius = '6px';
      btn.style.cursor = 'pointer';
      btn.style.display = 'flex';
      btn.style.alignItems = 'center';
      btn.style.justifyContent = 'center';
      btn.style.transition = 'all 0.12s ease';
      btn.style.userSelect = 'none';
      btn.style.webkitTapHighlightColor = 'transparent';

      if (isSelected) {
        btn.style.background = '#4F46E5';
        btn.style.color = '#FFFFFF';
        btn.style.border = '1.5px solid #4338CA';
        btn.style.fontWeight = '800';
        btn.style.boxShadow = '0 1px 4px rgba(79, 70, 229, 0.25)';
      } else {
        btn.style.background = '#F8FAFC';
        btn.style.border = '1px solid #E2E8F0';
        btn.style.fontWeight = '700';
        btn.style.boxShadow = 'none';
        if (dayOfWeek === 0) {
          btn.style.color = '#EF4444';
        } else if (dayOfWeek === 6) {
          btn.style.color = '#3B82F6';
        } else {
          btn.style.color = '#334155';
        }
      }

      btn.textContent = day;

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (configCandidateDates.includes(fullDateStr)) {
          configCandidateDates = configCandidateDates.filter(x => x !== fullDateStr);
        } else {
          configCandidateDates.push(fullDateStr);
        }
        renderConfigChips();
        renderConfigCalendar();
      });

      configCalDaysGrid.appendChild(btn);
    }
  }

  if (configCalPrevMonthBtn) {
    configCalPrevMonthBtn.addEventListener('click', () => {
      configCalMonth--;
      if (configCalMonth < 0) {
        configCalMonth = 11;
        configCalYear--;
      }
      renderConfigCalendar();
    });
  }

  if (configCalNextMonthBtn) {
    configCalNextMonthBtn.addEventListener('click', () => {
      configCalMonth++;
      if (configCalMonth > 11) {
        configCalMonth = 0;
        configCalYear++;
      }
      renderConfigCalendar();
    });
  }

  if (configAddCustomDateBtn && configCustomDateInput) {
    configAddCustomDateBtn.addEventListener('click', () => {
      const val = configCustomDateInput.value;
      if (!val) {
        showToast('추가할 날짜를 선택해 주세요.');
        return;
      }
      if (!configCandidateDates.includes(val)) {
        configCandidateDates.push(val);
        const parts = val.split('-').map(Number);
        if (parts.length === 3) {
          configCalYear = parts[0];
          configCalMonth = parts[1] - 1;
        }
        renderConfigChips();
        renderConfigCalendar();
        showToast('후보 날짜가 추가되었습니다.');
      } else {
        showToast('이미 추가된 날짜입니다.');
      }
      configCustomDateInput.value = '';
    });
  }

  if (saveDatePollConfigBtn) {
    saveDatePollConfigBtn.addEventListener('click', async () => {
      if (!isHostModeActive()) {
        showToast('주최자만 후보 일정을 설정할 수 있습니다.');
        return;
      }
      if (configCandidateDates.length === 0) {
        showToast('적어도 1개 이상의 후보 날짜를 선택해야 합니다.');
        return;
      }

      const startTime = configTimeStartSelect ? configTimeStartSelect.value : '11:00';
      const endTime = configTimeEndSelect ? configTimeEndSelect.value : '23:00';

      const parseM = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
      if (parseM(startTime) >= parseM(endTime)) {
        showToast('종료 시간은 시작 시간보다 늦어야 합니다.');
        return;
      }

      saveDatePollConfigBtn.disabled = true;
      saveDatePollConfigBtn.textContent = '⏳ 저장 중...';

      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/date-poll/config`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Host-Token': hostToken
          },
          body: JSON.stringify({
            host_token: hostToken,
            candidate_dates: configCandidateDates,
            time_range_start: startTime,
            time_range_end: endTime,
            slot_interval_minutes: configInterval
          })
        });

        const d = await res.json();
        if (res.ok && d.success) {
          showToast('체크 가능 일정이 저장 및 적용되었습니다! ✨');
          await loadDatePollData();
          switchScheduleSubTab('input');
        } else {
          showToast(d.message || '체크 가능 일정 설정에 실패했습니다.');
        }
      } catch (err) {
        console.error(err);
        showToast('설정 저장 중 오류가 발생했습니다.');
      } finally {
        saveDatePollConfigBtn.disabled = false;
        saveDatePollConfigBtn.textContent = '💾 체크 가능 일정 저장 및 적용하기';
      }
    });
  }

  // 주최자 직접 입력 확정 토글
  if (toggleDirectConfirmBtn && hostDirectConfirmForm) {
    toggleDirectConfirmBtn.addEventListener('click', () => {
      const isVisible = hostDirectConfirmForm.style.display === 'block';
      hostDirectConfirmForm.style.display = isVisible ? 'none' : 'block';
      toggleDirectConfirmBtn.textContent = isVisible ? '✏️ 직접 입력 확정' : '닫기 ✕';
      if (!isVisible && directConfirmInput) directConfirmInput.focus();
    });
  }

  // 주최자 직접 입력 확정 제출
  if (submitDirectConfirmBtn && directConfirmInput) {
    submitDirectConfirmBtn.addEventListener('click', async () => {
      const timeText = directConfirmInput.value.trim();
      if (!timeText) {
        showToast('확정할 일시 텍스트를 입력해 주세요.');
        return;
      }
      if (!confirm(`"${timeText}" 일정으로 모임 일시를 최종 확정하시겠습니까?`)) {
        return;
      }
      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/date-poll/confirm`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Host-Token': hostToken
          },
          body: JSON.stringify({
            host_token: hostToken,
            formatted_time: timeText
          })
        });
        const d = await res.json();
        if (res.ok && d.success) {
          showToast('모임 일정이 확정되었습니다! 🎉');
          await loadMeetingData();
        } else {
          showToast(d.message || '일정 확정에 실패했습니다.');
        }
      } catch (err) {
        console.error(err);
        showToast('일정 확정 중 오류가 발생했습니다.');
      }
    });
  }

  // 주최자 일정 확정 취소 핸들러
  async function handleCancelScheduleConfirm() {
    if (!confirm('정말로 모임 일정 확정을 취소하고 다시 일정 조율(투표)을 진행하시겠습니까?')) {
      return;
    }
    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/date-poll/cancel-confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': hostToken
        },
        body: JSON.stringify({ host_token: hostToken })
      });
      const d = await res.json();
      if (res.ok && d.success) {
        showToast(d.message || '일정 확정이 취소되었습니다. 다시 조율을 시작합니다.');
        await loadMeetingData();
      } else {
        showToast(d.message || '확정 취소에 실패했습니다.');
      }
    } catch (err) {
      console.error(err);
      showToast('확정 취소 중 오류가 발생했습니다.');
    }
  }

  if (cancelScheduleConfirmBtn) {
    cancelScheduleConfirmBtn.addEventListener('click', handleCancelScheduleConfirm);
  }
  if (topCancelScheduleConfirmBtn) {
    topCancelScheduleConfirmBtn.addEventListener('click', handleCancelScheduleConfirm);
  }

  function isMemberUser() {
    let kakaoUser = null;
    try {
      kakaoUser = JSON.parse(localStorage.getItem('allmeet_kakao_user') || 'null');
    } catch (e) {}
    if (kakaoUser && kakaoUser.id) return true;
    if (currentMeeting && (currentMeeting.is_member || currentMeeting.is_host)) return true;
    if (isHostModeActive()) return true;
    return false;
  }

  function getEffectiveVoterNickname() {
    let kakaoUser = null;
    try {
      kakaoUser = JSON.parse(localStorage.getItem('allmeet_kakao_user') || 'null');
    } catch (e) {}
    if (kakaoUser && (kakaoUser.nickname || (kakaoUser.properties && kakaoUser.properties.nickname))) {
      return (kakaoUser.nickname || kakaoUser.properties.nickname).trim();
    }
    const voterName = (localStorage.getItem('voter_name') || '').trim();
    if (voterName) return voterName;
    if (isHostModeActive() && currentMeeting && currentMeeting.host_name) {
      return currentMeeting.host_name.trim();
    }
    if (currentMeeting && currentMeeting.is_host && currentMeeting.host_name) {
      return currentMeeting.host_name.trim();
    }
    return '';
  }

  // 일정 투표 데이터 조회
  async function loadDatePollData() {
    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/date-poll`);
      if (!res.ok) return;
      datePollData = await res.json();

      const isHost = isHostModeActive();

      // 주최자 체크 가능 후보 일정 설정 서브탭 노출 제어
      if (scheduleSubTabConfigBtn && scheduleSubTabsContainer) {
        if (isHost) {
          scheduleSubTabConfigBtn.style.display = 'block';
          scheduleSubTabsContainer.style.gridTemplateColumns = '1fr 1fr 1fr';
        } else {
          scheduleSubTabConfigBtn.style.display = 'none';
          scheduleSubTabsContainer.style.gridTemplateColumns = '1fr 1fr';
          if (currentScheduleSubTab === 'config') {
            switchScheduleSubTab('input');
          }
        }
      }

      // 주최자 수동 직접 확정 폼 표시 여부
      if (hostDirectConfirmWrap) {
        hostDirectConfirmWrap.style.display = isHost ? 'block' : 'none';
      }

      // 회원 인증 배지 표시 여부
      const isMember = isMemberUser();
      const scheduleMemberBadge = document.getElementById('scheduleMemberBadge');
      if (scheduleMemberBadge) {
        scheduleMemberBadge.style.display = isMember ? 'inline-block' : 'none';
      }

      // 닉네임 자동 연동 (앞선 세션/게스트/카카오/주최자 닉네임)
      const effectiveNick = getEffectiveVoterNickname();
      if (scheduleNicknameInput) {
        scheduleNicknameInput.value = effectiveNick;
      }
      const scheduleActiveVoterName = document.getElementById('scheduleActiveVoterName');
      if (scheduleActiveVoterName) {
        scheduleActiveVoterName.textContent = effectiveNick || '참여자 (입력 필요)';
      }

      const savedPin = localStorage.getItem('voter_pin') || '';
      if (schedulePinInput && !schedulePinInput.value) {
        schedulePinInput.value = savedPin;
      }

      // 만약 저장된 닉네임의 기존 투표가 있다면 내 선택 슬롯 복원
      const lookupNick = effectiveNick || localStorage.getItem('voter_name') || '';
      if (lookupNick && datePollData.participants) {
        const myPart = datePollData.participants.find(p => p.nickname === lookupNick);
        if (myPart && myPart.slots && mySelectedSlots.size === 0) {
          mySelectedSlots = new Set(myPart.slots);
        }
      }

      if (mySelectedSlotsCountBadge) {
        mySelectedSlotsCountBadge.textContent = `${mySelectedSlots.size}개 선택됨`;
      }

      // 상단 배너 상태
      const isConfirmed = datePollData.status === 'CONFIRMED';
      if (scheduleStatusBadge) {
        scheduleStatusBadge.textContent = isConfirmed ? '일정 확정됨' : '투표 진행 중';
        scheduleStatusBadge.style.background = isConfirmed ? '#10B981' : '#4F46E5';
        scheduleStatusBadge.style.color = '#FFFFFF';
        scheduleStatusBadge.style.border = 'none';
      }
      if (scheduleParticipantCountBadge) {
        scheduleParticipantCountBadge.textContent = `참여 ${datePollData.participant_count || 0}명`;
      }
      if (scheduleConfirmedBox && scheduleConfirmedText) {
        if (isConfirmed) {
          scheduleConfirmedBox.style.display = 'block';
          scheduleConfirmedText.textContent = datePollData.confirmed_slot?.formatted || currentMeeting.meeting_time || '확정됨';
          if (scheduleBannerDesc) {
            scheduleBannerDesc.innerHTML = '모임 일정이 최종 확정되었습니다!<br>아래 시간표와 장소 투표 탭으로 이동해 모임을 준비하세요.';
          }
        } else {
          scheduleConfirmedBox.style.display = 'none';
          if (scheduleBannerDesc) {
            scheduleBannerDesc.innerHTML = '가능한 시간대를 터치하여 선택 후 제출해 주세요.<br>모두의 시간이 실시간으로 모여 최적의 일시를 찾아드립니다!';
          }
        }
      }

      if (cancelScheduleConfirmBtn) {
        cancelScheduleConfirmBtn.style.display = (isHost && isConfirmed) ? 'inline-flex' : 'none';
      }

      if (submitScheduleResponseBtn) {
        if (isConfirmed) {
          submitScheduleResponseBtn.disabled = true;
          submitScheduleResponseBtn.textContent = '✅ 모임 일정이 확정되어 투표가 마감되었습니다';
          submitScheduleResponseBtn.style.background = '#94A3B8';
        } else {
          submitScheduleResponseBtn.disabled = false;
          submitScheduleResponseBtn.textContent = '✨ 내 일정 투표 제출 / 수정하기';
          submitScheduleResponseBtn.style.background = '#4F46E5';
        }
      }

      // 추천 카드 렌더링
      renderScheduleRecommendations(datePollData.recommendations || []);

      // 입력 매트릭스 그리드 렌더링
      renderScheduleMatrixGrid();

      // 히트맵 그리드 렌더링
      renderScheduleHeatmapGrid();

      // 참여자 목록 렌더링
      renderScheduleRespondents(datePollData.participants || []);

    } catch (err) {
      console.error('loadDatePollData error:', err);
    }
  }

  // 1. 추천 카드 (Top 3) 렌더링
  function renderScheduleRecommendations(recommendations) {
    if (!scheduleRecommendationsList) return;
    scheduleRecommendationsList.innerHTML = '';

    if (!recommendations || recommendations.length === 0) {
      scheduleRecommendationsList.innerHTML = `
        <div style="text-align: center; padding: 18px 12px; color: #94A3B8; font-size: 0.82rem; background: #F8FAFC; border-radius: 8px;">
          아직 투표한 참여자가 없습니다.<br>아래에서 가능한 시간을 먼저 선택해 보세요!
        </div>
      `;
      return;
    }

    const isHost = isHostModeActive();
    const isConfirmed = datePollData && datePollData.status === 'CONFIRMED';
    const medals = ['🥇 1위', '🥈 2위', '🥉 3위'];

    recommendations.forEach((rec, idx) => {
      const card = document.createElement('div');
      if (idx === 0) {
        card.style.background = 'linear-gradient(180deg, #F8FAFF 0%, #FFFFFF 100%)';
        card.style.border = '1.5px solid #6366F1';
        card.style.boxShadow = '0 4px 16px -2px rgba(99, 102, 241, 0.12)';
      } else {
        card.style.background = '#FFFFFF';
        card.style.border = '1px solid #E2E8F0';
        card.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.02)';
      }
      card.style.borderRadius = '16px';
      card.style.padding = '14px 16px';
      card.style.display = 'flex';
      card.style.justifyContent = 'space-between';
      card.style.alignItems = 'center';
      card.style.gap = '14px';

      const isAllAvailable = rec.count === rec.total && rec.total > 0;
      const countBadgeBg = isAllAvailable ? '#ECFDF5' : '#EEF2FF';
      const countBadgeColor = isAllAvailable ? '#059669' : '#4F46E5';
      const countBadgeBorder = isAllAvailable ? '1px solid #A7F3D0' : '1px solid #C7D2FE';
      const countBadgeText = isAllAvailable ? `전원 ${rec.count}명 가능 (100%)` : `${rec.count}/${rec.total}명 가능 (${rec.ratio}%)`;

      // 날짜 + 요일 + 시간 포맷 (예: 12/16(수) 12:00 ~ 13:00)
      let dateTimeText = rec.formatted;
      if (rec.date && rec.start_time && rec.end_time) {
        const dParts = rec.date.split('-');
        if (dParts.length === 3) {
          const m = parseInt(dParts[1], 10);
          const d = parseInt(dParts[2], 10);
          const dayStr = rec.day_name ? `(${rec.day_name})` : '';
          dateTimeText = `${m}/${d}${dayStr} ${rec.start_time} ~ ${rec.end_time}`;
        }
      }

      // 좌측 정보 영역 (1줄: 등수 + 날짜/시간, 2줄: 가능 인원 배지, 3줄: 명단)
      const infoWrap = document.createElement('div');
      infoWrap.style.flex = '1';
      infoWrap.style.minWidth = '0';
      infoWrap.style.display = 'flex';
      infoWrap.style.flexDirection = 'column';
      infoWrap.style.gap = '6px';

      // 1줄: 등수 + 날짜/시간 전부 표시
      const topRow = document.createElement('div');
      topRow.style.display = 'flex';
      topRow.style.alignItems = 'center';
      topRow.style.gap = '8px';
      topRow.style.minWidth = '0';

      const rankBadge = document.createElement('span');
      rankBadge.style.fontSize = '0.72rem';
      rankBadge.style.fontWeight = '700';
      if (idx === 0) {
        rankBadge.style.color = '#B45309';
        rankBadge.style.background = '#FEF3C7';
        rankBadge.style.border = '1px solid #FDE68A';
      } else if (idx === 1) {
        rankBadge.style.color = '#475569';
        rankBadge.style.background = '#F1F5F9';
        rankBadge.style.border = '1px solid #CBD5E1';
      } else {
        rankBadge.style.color = '#C2410C';
        rankBadge.style.background = '#FFF7ED';
        rankBadge.style.border = '1px solid #FED7AA';
      }
      rankBadge.style.padding = '2.5px 8px';
      rankBadge.style.borderRadius = '6px';
      rankBadge.style.whiteSpace = 'nowrap';
      rankBadge.style.flexShrink = '0';
      rankBadge.textContent = medals[idx] || `${idx + 1}위`;
      topRow.appendChild(rankBadge);

      const dateTimeSpan = document.createElement('span');
      dateTimeSpan.style.fontSize = '0.96rem';
      dateTimeSpan.style.fontWeight = '700';
      dateTimeSpan.style.color = '#0F172A';
      dateTimeSpan.style.letterSpacing = '-0.02em';
      dateTimeSpan.style.whiteSpace = 'nowrap';
      dateTimeSpan.style.overflow = 'hidden';
      dateTimeSpan.style.textOverflow = 'ellipsis';
      dateTimeSpan.textContent = dateTimeText;
      topRow.appendChild(dateTimeSpan);

      infoWrap.appendChild(topRow);

      // 2줄: 몇 명이 가능한지 배지
      const midRow = document.createElement('div');
      midRow.style.display = 'flex';
      midRow.style.alignItems = 'center';
      midRow.style.gap = '6px';

      const countBadge = document.createElement('span');
      countBadge.style.fontSize = '0.72rem';
      countBadge.style.fontWeight = '600';
      countBadge.style.color = countBadgeColor;
      countBadge.style.background = countBadgeBg;
      countBadge.style.border = countBadgeBorder;
      countBadge.style.padding = '2px 8px';
      countBadge.style.borderRadius = '6px';
      countBadge.style.whiteSpace = 'nowrap';
      countBadge.textContent = countBadgeText;
      midRow.appendChild(countBadge);
      infoWrap.appendChild(midRow);

      // 3줄: 누가 가능한지 명단
      let membersHtml = '';
      if (rec.available_nicknames && rec.available_nicknames.length > 0) {
        membersHtml += `<span style="color: #64748B; font-weight: 500;">가능: </span><span style="color: #334155; font-weight: 600;">${escapeHtml(rec.available_nicknames.join(', '))}</span>`;
      }
      if (rec.unavailable_nicknames && rec.unavailable_nicknames.length > 0) {
        membersHtml += `<span style="color: #94A3B8; font-weight: 400; margin-left: 6px;">(불가: ${escapeHtml(rec.unavailable_nicknames.join(', '))})</span>`;
      }

      if (membersHtml) {
        const bottomRow = document.createElement('div');
        bottomRow.style.fontSize = '0.74rem';
        bottomRow.style.lineHeight = '1.35';
        bottomRow.style.wordBreak = 'break-word';
        bottomRow.innerHTML = membersHtml;
        infoWrap.appendChild(bottomRow);
      }

      card.appendChild(infoWrap);

      // 우측 영역: 확정 버튼 (주최자 & 미확정 시) 또는 확정됨 배지
      const actionWrap = document.createElement('div');
      actionWrap.style.flexShrink = '0';
      actionWrap.style.display = 'flex';
      actionWrap.style.alignItems = 'center';

      if (isHost && !isConfirmed) {
        const confirmCheckBtn = document.createElement('button');
        confirmCheckBtn.type = 'button';
        confirmCheckBtn.className = 'btn-confirm-check';
        confirmCheckBtn.title = `"${dateTimeText}" 일정으로 모임 확정하기`;
        confirmCheckBtn.style.display = 'inline-flex';
        confirmCheckBtn.style.alignItems = 'center';
        confirmCheckBtn.style.gap = '5px';
        confirmCheckBtn.style.fontSize = '0.82rem';
        confirmCheckBtn.style.fontWeight = '700';
        confirmCheckBtn.style.background = '#4F46E5';
        confirmCheckBtn.style.color = '#FFFFFF';
        confirmCheckBtn.style.border = 'none';
        confirmCheckBtn.style.borderRadius = '10px';
        confirmCheckBtn.style.padding = '8px 16px';
        confirmCheckBtn.style.cursor = 'pointer';
        confirmCheckBtn.style.whiteSpace = 'nowrap';
        confirmCheckBtn.style.boxShadow = '0 2px 6px rgba(79, 70, 229, 0.22)';
        confirmCheckBtn.style.transition = 'all 0.15s ease';
        confirmCheckBtn.innerHTML = `<span style="font-size: 0.82rem; font-weight: 900;">✔</span><span>확정</span>`;

        confirmCheckBtn.addEventListener('mouseenter', () => {
          confirmCheckBtn.style.background = '#4338CA';
        });
        confirmCheckBtn.addEventListener('mouseleave', () => {
          confirmCheckBtn.style.background = '#4F46E5';
        });

        confirmCheckBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (!confirm(`"${dateTimeText}" 일정으로 모임 일시를 최종 확정하시겠습니까?`)) {
            return;
          }
          try {
            const res = await fetch(`/api/meetings/${MEETING_ID}/date-poll/confirm`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Host-Token': hostToken
              },
              body: JSON.stringify({
                host_token: hostToken,
                formatted_time: dateTimeText,
                confirmed_slot: {
                  date: rec.date,
                  start_time: rec.start_time,
                  end_time: rec.end_time
                }
              })
            });
            const d = await res.json();
            if (res.ok && d.success) {
              showToast('모임 일정이 최종 확정되었습니다! 🎉');
              await loadMeetingData();
            } else {
              showToast(d.message || '일정 확정에 실패했습니다.');
            }
          } catch (err) {
            console.error(err);
            showToast('일정 확정 중 오류가 발생했습니다.');
          }
        });

        actionWrap.appendChild(confirmCheckBtn);
        card.appendChild(actionWrap);
      } else if (isConfirmed) {
        const isThisSlotConfirmed = (datePollData.confirmed_slot && datePollData.confirmed_slot.date === rec.date && datePollData.confirmed_slot.start_time === rec.start_time) || (currentMeeting && currentMeeting.meeting_time && currentMeeting.meeting_time.includes(rec.start_time));
        if (isThisSlotConfirmed) {
          const confirmedBadge = document.createElement('span');
          confirmedBadge.style.fontSize = '0.74rem';
          confirmedBadge.style.fontWeight = '800';
          confirmedBadge.style.color = '#10B981';
          confirmedBadge.style.background = '#ECFDF5';
          confirmedBadge.style.border = '1px solid #A7F3D0';
          confirmedBadge.style.borderRadius = '7px';
          confirmedBadge.style.padding = '5px 10px';
          confirmedBadge.style.whiteSpace = 'nowrap';
          confirmedBadge.innerHTML = `✔ 확정됨`;
          actionWrap.appendChild(confirmedBadge);
          card.appendChild(actionWrap);
        }
      }

      scheduleRecommendationsList.appendChild(card);
    });
  }

  // 2. 가용 시간 입력 매트릭스 그리드 렌더링
  function renderScheduleMatrixGrid() {
    if (!scheduleMatrixGridWrapper || !datePollData) return;
    const candidateDates = datePollData.candidate_dates || [];
    if (candidateDates.length === 0) {
      scheduleMatrixGridWrapper.innerHTML = '<div style="padding: 16px; text-align: center; color: #94A3B8;">설정된 후보 날짜가 없습니다.</div>';
      return;
    }

    const timeStart = datePollData.time_range_start || '11:00';
    const timeEnd = datePollData.time_range_end || '23:00';
    const interval = Number(datePollData.slot_interval_minutes || 60);

    const parseM = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const startM = parseM(timeStart);
    const endM = parseM(timeEnd);

    const timeSlots = [];
    let cur = startM;
    while (cur < endM) {
      const h = Math.floor(cur / 60);
      const m = cur % 60;
      timeSlots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      cur += interval;
    }

    const koreanDays = ['일', '월', '화', '수', '목', '금', '토'];

    let tableHtml = `
      <table style="width: 100%; border-collapse: collapse; text-align: center; font-size: 0.78rem;">
        <thead>
          <tr style="background: #F8FAFC; border-bottom: 1.5px solid #CBD5E1;">
            <th style="padding: 8px 6px; font-weight: 700; color: #64748B; width: 55px; border-right: 1px solid #E2E8F0; white-space: nowrap;">시간</th>
    `;

    candidateDates.forEach((dStr) => {
      const dt = new Date(dStr + 'T00:00:00');
      const dayName = koreanDays[dt.getDay()];
      const dayColor = dt.getDay() === 0 ? '#EF4444' : (dt.getDay() === 6 ? '#3B82F6' : '#1E293B');
      const dateShort = `${dt.getMonth() + 1}/${dt.getDate()}(${dayName})`;

      tableHtml += `
        <th style="padding: 8px 4px; border-right: 1px solid #E2E8F0; min-width: 62px;">
          <div style="font-weight: 800; color: ${dayColor}; font-size: 0.82rem;">${dateShort}</div>
        </th>
      `;
    });

    tableHtml += `
          </tr>
        </thead>
        <tbody>
    `;

    timeSlots.forEach(tStr => {
      tableHtml += `
        <tr style="border-bottom: 1px solid #F1F5F9;">
          <td style="padding: 6px 4px; font-weight: 700; color: #64748B; background: #F8FAFC; border-right: 1px solid #E2E8F0; font-size: 0.74rem;">${tStr}</td>
      `;

      candidateDates.forEach(dStr => {
        const slotKey = `${dStr} ${tStr}`;
        const isSelected = mySelectedSlots.has(slotKey);
        const cellBg = isSelected ? '#4F46E5' : '#FFFFFF';
        const cellColor = isSelected ? '#FFFFFF' : '#CBD5E1';
        const cellText = isSelected ? '✓' : '';

        tableHtml += `
          <td style="padding: 2px; border-right: 1px solid #E2E8F0;">
            <button type="button" class="matrix-slot-btn" data-slot="${slotKey}" style="width: 100%; height: 34px; border: ${isSelected ? '1.5px solid #4338CA' : '1px solid #E2E8F0'}; border-radius: 6px; background: ${cellBg}; color: ${cellColor}; font-size: 0.92rem; font-weight: 800; cursor: pointer; transition: all 0.1s ease; display: flex; align-items: center; justify-content: center;">
              ${cellText}
            </button>
          </td>
        `;
      });

      tableHtml += `</tr>`;
    });

    tableHtml += `
        </tbody>
      </table>
    `;

    scheduleMatrixGridWrapper.innerHTML = tableHtml;

    // 슬롯 버튼 클릭 토글
    const slotBtns = scheduleMatrixGridWrapper.querySelectorAll('.matrix-slot-btn');
    slotBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const slotKey = btn.getAttribute('data-slot');
        if (mySelectedSlots.has(slotKey)) {
          mySelectedSlots.delete(slotKey);
          btn.style.background = '#FFFFFF';
          btn.style.color = '#CBD5E1';
          btn.style.borderColor = '#E2E8F0';
          btn.style.borderWidth = '1px';
          btn.textContent = '';
        } else {
          mySelectedSlots.add(slotKey);
          btn.style.background = '#4F46E5';
          btn.style.color = '#FFFFFF';
          btn.style.borderColor = '#4338CA';
          btn.style.borderWidth = '1.5px';
          btn.textContent = '✓';
        }
        if (mySelectedSlotsCountBadge) {
          mySelectedSlotsCountBadge.textContent = `${mySelectedSlots.size}개 선택됨`;
        }
      });
    });

    // 해당 날짜 종일 토글 버튼
    const allDayBtns = scheduleMatrixGridWrapper.querySelectorAll('.all-day-toggle-btn');
    allDayBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const dStr = btn.getAttribute('data-date');
        const daySlotKeys = timeSlots.map(tStr => `${dStr} ${tStr}`);
        const allSelected = daySlotKeys.every(k => mySelectedSlots.has(k));

        if (allSelected) {
          daySlotKeys.forEach(k => mySelectedSlots.delete(k));
        } else {
          daySlotKeys.forEach(k => mySelectedSlots.add(k));
        }

        if (mySelectedSlotsCountBadge) {
          mySelectedSlotsCountBadge.textContent = `${mySelectedSlots.size}개 선택됨`;
        }
        renderScheduleMatrixGrid();
      });
    });
  }

  // 3. 히트맵 그리드 렌더링
  function renderScheduleHeatmapGrid() {
    if (!scheduleHeatmapGridWrapper || !datePollData) return;
    const candidateDates = datePollData.candidate_dates || [];
    const heatmap = datePollData.heatmap || {};
    const totalP = datePollData.participant_count || 0;

    if (candidateDates.length === 0) {
      scheduleHeatmapGridWrapper.innerHTML = '<div style="padding: 16px; text-align: center; color: #94A3B8;">설정된 후보 날짜가 없습니다.</div>';
      return;
    }

    const timeStart = datePollData.time_range_start || '11:00';
    const timeEnd = datePollData.time_range_end || '23:00';
    const interval = Number(datePollData.slot_interval_minutes || 60);

    const parseM = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const startM = parseM(timeStart);
    const endM = parseM(timeEnd);

    const timeSlots = [];
    let cur = startM;
    while (cur < endM) {
      const h = Math.floor(cur / 60);
      const m = cur % 60;
      timeSlots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      cur += interval;
    }

    const koreanDays = ['일', '월', '화', '수', '목', '금', '토'];

    let tableHtml = `
      <table style="width: 100%; border-collapse: collapse; text-align: center; font-size: 0.78rem;">
        <thead>
          <tr style="background: #F8FAFC; border-bottom: 1.5px solid #CBD5E1;">
            <th style="padding: 8px 6px; font-weight: 700; color: #64748B; width: 55px; border-right: 1px solid #E2E8F0; white-space: nowrap;">시간</th>
    `;

    candidateDates.forEach(dStr => {
      const dt = new Date(dStr + 'T00:00:00');
      const dayName = koreanDays[dt.getDay()];
      const dayColor = dt.getDay() === 0 ? '#EF4444' : (dt.getDay() === 6 ? '#3B82F6' : '#1E293B');
      const dateShort = `${dt.getMonth() + 1}/${dt.getDate()}(${dayName})`;

      tableHtml += `
        <th style="padding: 8px 4px; border-right: 1px solid #E2E8F0; min-width: 68px;">
          <div style="font-weight: 800; color: ${dayColor};">${dateShort}</div>
        </th>
      `;
    });

    tableHtml += `
          </tr>
        </thead>
        <tbody>
    `;

    timeSlots.forEach(tStr => {
      tableHtml += `
        <tr style="border-bottom: 1px solid #F1F5F9;">
          <td style="padding: 6px 4px; font-weight: 700; color: #64748B; background: #F8FAFC; border-right: 1px solid #E2E8F0; font-size: 0.74rem;">${tStr}</td>
      `;

      candidateDates.forEach(dStr => {
        const slotKey = `${dStr} ${tStr}`;
        const slotInfo = heatmap[slotKey] || { count: 0, total: totalP, available_nicknames: [], unavailable_nicknames: [] };
        const c = slotInfo.count;

        let bg = '#F1F5F9';
        let color = '#94A3B8';
        if (totalP > 0) {
          const ratio = c / totalP;
          if (c === 0) {
            bg = '#F1F5F9';
            color = '#94A3B8';
          } else if (ratio <= 0.35) {
            bg = '#EDE9FE';
            color = '#5B21B6';
          } else if (ratio <= 0.7) {
            bg = '#A5B4FC';
            color = '#1E1B4B';
          } else if (ratio < 1.0) {
            bg = '#818CF8';
            color = '#FFFFFF';
          } else {
            bg = '#4F46E5';
            color = '#FFFFFF';
          }
        }

        tableHtml += `
          <td style="padding: 2px; border-right: 1px solid #E2E8F0;">
            <button type="button" class="heatmap-cell-btn" data-slot="${slotKey}" style="width: 100%; height: 34px; border: 1px solid transparent; border-radius: 6px; background: ${bg}; color: ${color}; font-size: 0.76rem; font-weight: ${c > 0 ? '800' : '600'}; cursor: pointer; transition: all 0.15s ease;">
              ${c > 0 ? `${c}명` : '-'}
            </button>
          </td>
        `;
      });

      tableHtml += `</tr>`;
    });

    tableHtml += `
        </tbody>
      </table>
    `;

    scheduleHeatmapGridWrapper.innerHTML = tableHtml;

    // 히트맵 셀 터치/클릭 시 상세 인원 팝오버 표시
    const cellBtns = scheduleHeatmapGridWrapper.querySelectorAll('.heatmap-cell-btn');
    cellBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const slotKey = btn.getAttribute('data-slot');
        const slotInfo = heatmap[slotKey] || { count: 0, total: totalP, available_nicknames: [], unavailable_nicknames: [] };

        const [dStr, tStr] = slotKey.split(' ');
        const dt = new Date(dStr + 'T00:00:00');
        const dayName = koreanDays[dt.getDay()];
        const formattedDate = `${dt.getMonth() + 1}월 ${dt.getDate()}일(${dayName}) ${tStr}`;

        if (heatmapSlotDetailBox) heatmapSlotDetailBox.style.display = 'block';
        if (heatmapSlotDetailTime) heatmapSlotDetailTime.textContent = formattedDate;
        if (heatmapSlotDetailCount) heatmapSlotDetailCount.textContent = `${slotInfo.count}/${totalP}명 가능`;
        if (heatmapSlotAvailList) {
          heatmapSlotAvailList.textContent = (slotInfo.available_nicknames && slotInfo.available_nicknames.length > 0)
            ? slotInfo.available_nicknames.join(', ')
            : '없음';
        }
        if (heatmapSlotUnavailList) {
          heatmapSlotUnavailList.textContent = (slotInfo.unavailable_nicknames && slotInfo.unavailable_nicknames.length > 0)
            ? slotInfo.unavailable_nicknames.join(', ')
            : '없음';
        }
      });
    });
  }

  // 4. 응답 완료 참여자 목록 렌더링
  function renderScheduleRespondents(participants) {
    if (!scheduleRespondentsList || !scheduleRespondentsCount) return;
    const votedCount = participants ? participants.length : 0;
    const totalCount = (currentMeeting && Array.isArray(currentMeeting.participants) && currentMeeting.participants.length > 0)
      ? Math.max(currentMeeting.participants.length, votedCount)
      : votedCount;
    const percent = totalCount > 0 ? Math.round((votedCount / totalCount) * 100) : 0;

    scheduleRespondentsCount.textContent = totalCount > votedCount ? `${votedCount}/${totalCount}명` : `${votedCount}명`;
    if (scheduleRespondentsPercent) {
      scheduleRespondentsPercent.textContent = `${percent}% 완료`;
      if (percent >= 100) {
        scheduleRespondentsPercent.style.background = '#D1FAE5';
        scheduleRespondentsPercent.style.color = '#047857';
        scheduleRespondentsPercent.style.border = '1px solid #A7F3D0';
      } else {
        scheduleRespondentsPercent.style.background = '#EEF2FF';
        scheduleRespondentsPercent.style.color = '#4F46E5';
        scheduleRespondentsPercent.style.border = '1px solid #C7D2FE';
      }
    }
    scheduleRespondentsList.innerHTML = '';

    if (!participants || participants.length === 0) {
      scheduleRespondentsList.innerHTML = '<span style="font-size: 0.74rem; color: #94A3B8;">아직 응답한 참여자가 없습니다.</span>';
      return;
    }

    participants.forEach(p => {
      const chip = document.createElement('span');
      chip.style.cssText = 'display: inline-flex; align-items: center; gap: 4px; background: #EEF2FF; color: #4338CA; border: 1px solid #C7D2FE; border-radius: 12px; padding: 3px 9px; font-size: 0.74rem; font-weight: 700;';
      chip.innerHTML = `<span>👤</span> <span>${escapeHtml(p.nickname)}</span>`;
      scheduleRespondentsList.appendChild(chip);
    });
  }

  // 5. 내 일정 제출/수정 버튼 클릭
  if (submitScheduleResponseBtn) {
    submitScheduleResponseBtn.addEventListener('click', async () => {
      let nick = (scheduleNicknameInput ? scheduleNicknameInput.value.trim() : '') || getEffectiveVoterNickname();
      const isMember = isMemberUser();
      let pin = (schedulePinInput ? schedulePinInput.value.trim() : '') || localStorage.getItem('voter_pin') || '';

      if (!nick) {
        // 앞서 입력된 닉네임이 전혀 없을 경우에만 닉네임 설정 모달 호출
        openGuestNicknameModal(async (enteredNick) => {
          if (enteredNick) {
            if (scheduleNicknameInput) scheduleNicknameInput.value = enteredNick;
            const scheduleActiveVoterName = document.getElementById('scheduleActiveVoterName');
            if (scheduleActiveVoterName) scheduleActiveVoterName.textContent = enteredNick;
            submitScheduleResponseBtn.click();
          }
        });
        return;
      }

      let kakaoUser = null;
      try {
        kakaoUser = JSON.parse(localStorage.getItem('allmeet_kakao_user') || 'null');
      } catch (e) {}

      localStorage.setItem('voter_name', nick);
      if (pin) {
        localStorage.setItem('voter_pin', pin);
      }

      submitScheduleResponseBtn.disabled = true;
      submitScheduleResponseBtn.innerHTML = '<div class="spinner" style="width: 16px; height: 16px; border-width: 2px;"></div> 저장 중...';

      try {
        const reqUserId = kakaoUser && kakaoUser.id ? String(kakaoUser.id) : (currentMeeting && currentMeeting.host_user_id ? String(currentMeeting.host_user_id) : null);
        const headers = {
          'Content-Type': 'application/json',
          'X-Participant-Id': participantId
        };
        if (reqUserId) {
          headers['X-User-Id'] = reqUserId;
        }

        const res = await fetch(`/api/meetings/${MEETING_ID}/date-poll/responses`, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify({
            nickname: nick,
            pin: pin || '',
            is_member: isMember,
            user_id: reqUserId,
            available_slots: Array.from(mySelectedSlots)
          })
        });

        const d = await res.json();
        if (res.ok && d.success) {
          showToast(d.message || '일정이 성공적으로 저장되었습니다! 🎉');
          await loadDatePollData();
          // 제출 후 히트맵 서브탭으로 자동 전환하여 실시간 현황 확인
          if (scheduleSubTabHeatmapBtn) {
            scheduleSubTabHeatmapBtn.click();
          }
        } else {
          showToast(d.message || '일정 저장에 실패했습니다.');
        }
      } catch (err) {
        console.error(err);
        showToast('일정 저장 중 오류가 발생했습니다.');
      } finally {
        submitScheduleResponseBtn.disabled = false;
        submitScheduleResponseBtn.innerHTML = '✨ 내 일정 투표 제출 / 수정하기';
      }
    });
  }

  // --- 지도 (카카오맵 Kakao Map SDK 연동) ---
  let map = null;
  let kakaoOverlays = [];
  let activePopupOverlay = null;
  const placeMarkers = {};
  let pendingMapUpdate = null;
  let isMapInitializing = false;
  let kakaoSdkLoadingPromise = null;

  const DEFAULT_MAP_CENTER_LAT = 37.5815;
  const DEFAULT_MAP_CENTER_LNG = 126.9360;
  const DEFAULT_MAP_ZOOM_LEVEL = 4;

  function getKakaoMapKey() {
    let key = null;
    if (typeof window !== 'undefined') {
      key = window.VITE_KAKAO_MAP_KEY || window.NEXT_PUBLIC_KAKAO_MAP_KEY || window.KAKAO_MAP_KEY || window.KAKAO_NATIVE_APP_KEY;
    }
    if (!key && typeof process !== 'undefined' && process && process.env) {
      key = process.env.VITE_KAKAO_MAP_KEY || process.env.NEXT_PUBLIC_KAKAO_MAP_KEY || process.env.KAKAO_MAP_KEY;
    }
    return (key && String(key).trim()) ? String(key).trim() : 'c691b00c8897f75490f714b190ab5c8c';
  }

  function loadKakaoMapSdk() {
    if (window.kakao && window.kakao.maps && typeof window.kakao.maps.load === 'function') {
      return Promise.resolve(window.kakao.maps);
    }

    if (kakaoSdkLoadingPromise) {
      return kakaoSdkLoadingPromise;
    }

    kakaoSdkLoadingPromise = new Promise((resolve, reject) => {
      const mapKey = getKakaoMapKey();
      const existingScript = document.querySelector('script[src*="dapi.kakao.com/v2/maps/sdk.js"]');

      const onLoaded = () => {
        if (window.kakao && window.kakao.maps) {
          resolve(window.kakao.maps);
        } else {
          reject(new Error('카카오맵 SDK 스크립트 로드 후 kakao.maps 객체를 찾을 수 없습니다.'));
        }
      };

      if (existingScript) {
        if (window.kakao && window.kakao.maps) {
          resolve(window.kakao.maps);
        } else {
          existingScript.addEventListener('load', onLoaded);
          existingScript.addEventListener('error', (err) => reject(err));
        }
        return;
      }

      const script = document.createElement('script');
      script.type = 'text/javascript';
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(mapKey)}&autoload=false&libraries=services,clusterer`;
      script.async = true;
      script.onload = onLoaded;
      script.onerror = (err) => {
        console.error('카카오맵 SDK 스크립트 로드 실패:', err);
        reject(err);
      };
      document.head.appendChild(script);
    });

    return kakaoSdkLoadingPromise;
  }

  function relayoutMap() {
    if (map) {
      if (typeof map.relayout === 'function') {
        map.relayout();
      } else if (typeof map.invalidateSize === 'function') {
        map.invalidateSize();
      }
    }
  }

  // --- 등록된 장소들의 좌표를 바탕으로 지도 중심 및 최적 줌 레벨로 자동 줌인/포커싱 ---
  function fitMapToPlaces(places = null, filterCategory = activeCategory) {
    if (!map || !window.kakao || !window.kakao.maps) return;

    relayoutMap();

    let target = places;
    if (!target && currentMeeting && Array.isArray(currentMeeting.candidate_places)) {
      target = currentMeeting.candidate_places;
    }
    if (!target || target.length === 0) return;

    if (filterCategory && filterCategory !== 'ALL') {
      const filtered = target.filter(p => (p.category || '기타') === filterCategory);
      if (filtered.length > 0) {
        target = filtered;
      }
    }

    const validCoords = [];
    target.forEach(p => {
      const latVal = parseFloat(p.lat || p.y || p.latitude);
      const lngVal = parseFloat(p.lng || p.x || p.longitude);
      if (!isNaN(latVal) && !isNaN(lngVal) && latVal > 0 && lngVal > 0) {
        validCoords.push({ lat: latVal, lng: lngVal, name: p.name || p.place_name || '' });
      }
    });

    if (validCoords.length === 0) return;

    try {
      if (validCoords.length === 1) {
        const single = validCoords[0];
        map.setCenter(new window.kakao.maps.LatLng(single.lat, single.lng));
        map.setLevel(3);
        return;
      }

      const bounds = new window.kakao.maps.LatLngBounds();
      validCoords.forEach(c => {
        bounds.extend(new window.kakao.maps.LatLng(c.lat, c.lng));
      });

      // 카카오 지도 표준 setBounds 적용 (상단 모아보기/필터 배지 여백 고려 상단 45px 패딩)
      try {
        map.setBounds(bounds, 45, 25, 25, 25);
      } catch (err) {
        map.setBounds(bounds);
      }

      // 너무 과도하게 확대된 경우(마커들이 바로 옆에 있어 레벨 1~2가 된 경우) 최소 레벨 3으로 보정
      if (map.getLevel() < 3) {
        map.setLevel(3);
      }
    } catch (e) {
      console.log('fitMapToPlaces error:', e);
    }
  }

  function initMap(callback) {
    if (map) {
      if (callback) callback(map);
      return;
    }

    if (isMapInitializing) {
      if (callback && kakaoSdkLoadingPromise) {
        kakaoSdkLoadingPromise.then(() => {
          if (window.kakao && window.kakao.maps) {
            window.kakao.maps.load(() => {
              if (callback && map) callback(map);
            });
          }
        });
      }
      return;
    }

    isMapInitializing = true;
    loadKakaoMapSdk().then(() => {
      window.kakao.maps.load(() => {
        const container = document.getElementById('map');
        if (!container) {
          isMapInitializing = false;
          return;
        }

        if (!map) {
          // 등록된 장소가 있으면 해당 장소 위치로 초기 중심 설정
          let initLat = DEFAULT_MAP_CENTER_LAT;
          let initLng = DEFAULT_MAP_CENTER_LNG;
          if (currentMeeting && Array.isArray(currentMeeting.candidate_places) && currentMeeting.candidate_places.length > 0) {
            const firstValid = currentMeeting.candidate_places.find(p => (p.lat || p.y || p.latitude) && (p.lng || p.x || p.longitude));
            if (firstValid) {
              const latVal = parseFloat(firstValid.lat || firstValid.y || firstValid.latitude);
              const lngVal = parseFloat(firstValid.lng || firstValid.x || firstValid.longitude);
              if (!isNaN(latVal) && !isNaN(lngVal) && latVal > 0 && lngVal > 0) {
                initLat = latVal;
                initLng = lngVal;
              }
            }
          }

          const options = {
            center: new window.kakao.maps.LatLng(initLat, initLng),
            level: DEFAULT_MAP_ZOOM_LEVEL
          };

          map = new window.kakao.maps.Map(container, options);

          // 우측 줌 컨트롤(ZoomControl) 추가
          const zoomControl = new window.kakao.maps.ZoomControl();
          map.addControl(zoomControl, window.kakao.maps.ControlPosition.RIGHT);

          setTimeout(() => {
            relayoutMap();
            fitMapToPlaces();
          }, 250);
        }

        isMapInitializing = false;
        if (callback) callback(map);
      });
    }).catch(err => {
      isMapInitializing = false;
      console.error('카카오맵 초기화 실패:', err);
      showMapErrorMessage(
        '카카오맵 Web 사이트 도메인 등록 필요',
        '카카오 디벨로퍼스(내 애플리케이션 > 앱 설정 > 플랫폼 > Web 플랫폼)의 [사이트 도메인]에 http://127.0.0.1:5000 을 추가해 주세요.'
      );
    });
  }

  function showMapErrorMessage(msg, detail) {
    const container = document.getElementById('map');
    if (!container) return;
    const currentDomain = window.location.origin;
    container.innerHTML = `
      <div style="width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #F8FAFC; border: 1.5px dashed #CBD5E1; border-radius: 12px; padding: 24px 16px; text-align: center; box-sizing: border-box;">
        <div style="font-size: 2rem; margin-bottom: 8px;">🗺️ 🌐</div>
        <div style="font-size: 0.95rem; font-weight: 800; color: #1E293B; margin-bottom: 6px;">
          ${escapeHtml(msg || '카카오맵 사이트 도메인 등록 필요')}
        </div>
        <div style="font-size: 0.82rem; color: #64748B; max-width: 340px; line-height: 1.5; word-break: keep-all; margin-bottom: 12px;">
          JavaScript 키는 정상 반영되었습니다! 다만 카카오 보안 정책에 따라 아래 주소를 Web 사이트 도메인에 등록하셔야 지도가 열립니다.
        </div>
        <div style="font-size: 0.8rem; background: #EFF6FF; color: #1E40AF; padding: 8px 14px; border-radius: 8px; font-weight: 700; border: 1px solid #BFDBFE; margin-bottom: 8px;">
          등록할 주소: <code style="color: #2563EB;">${escapeHtml(currentDomain)}</code>
        </div>
        <div style="font-size: 0.73rem; color: #64748B;">
          📍 경로: 카카오 디벨로퍼스 → 내 애플리케이션 → 앱 설정 → 플랫폼 → Web
        </div>
      </div>
    `;
  }

  // --- 등록된 후보 장소 접기/펼치기 토글 ---
  let isPlacesCollapsed = true;

  function togglePlacesCollapse(forceState) {
    const placesCard = document.getElementById('placesListCard');
    const placesBody = document.getElementById('placesCollapsibleBody');
    const iconEl = document.getElementById('togglePlacesIcon');
    const textEl = document.getElementById('togglePlacesText');

    if (typeof forceState === 'boolean') {
      isPlacesCollapsed = forceState;
    } else {
      isPlacesCollapsed = !isPlacesCollapsed;
    }

    if (placesCard) {
      if (isPlacesCollapsed) {
        placesCard.classList.add('is-collapsed');
      } else {
        placesCard.classList.remove('is-collapsed');
      }
    }

    if (placesBody) {
      placesBody.style.display = isPlacesCollapsed ? 'none' : 'block';
    }

    if (iconEl && textEl) {
      iconEl.textContent = isPlacesCollapsed ? '▾' : '▴';
      textEl.textContent = isPlacesCollapsed ? '펼치기' : '접기';
    }

    try {
      localStorage.setItem('allmeet_places_collapsed', isPlacesCollapsed ? '1' : '0');
    } catch (e) {}
  }

  function initPlacesCollapseToggle() {
    const toggleBtn = document.getElementById('togglePlacesCollapseBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePlacesCollapse();
      });
    }

    const placesCardHeader = document.getElementById('placesCardHeader');
    if (placesCardHeader) {
      placesCardHeader.addEventListener('click', (e) => {
        if (e.target.closest('#togglePlacesCollapseBtn') || e.target.closest('#openConfirmPlacesModalBtn') || e.target.closest('.custom-tooltip-wrap')) return;
        togglePlacesCollapse();
      });
    }

    const placesEditInfoIcon = document.getElementById('placesEditInfoIcon');
    if (placesEditInfoIcon) {
      placesEditInfoIcon.addEventListener('click', (e) => {
        e.stopPropagation();
        const tooltipContent = placesEditInfoIcon.parentElement ? placesEditInfoIcon.parentElement.querySelector('.custom-tooltip-content') : null;
        if (tooltipContent) {
          const isBlock = tooltipContent.style.display === 'block';
          tooltipContent.style.display = isBlock ? 'none' : 'block';
        }
      });
    }

    // 진입 시 후보 장소 목록이 기본 접힌 상태로 시작 (원할 때 언제든 펼침 가능)
    togglePlacesCollapse(true);
  }

  function updateMapMarkers(places, confirmedPlace, filterCategory = activeCategory) {
    if (!map) {
      pendingMapUpdate = { places, confirmedPlace, filterCategory };
      initMap(() => {
        if (pendingMapUpdate) {
          const p = pendingMapUpdate;
          pendingMapUpdate = null;
          renderKakaoMarkers(p.places, p.confirmedPlace, p.filterCategory);
        }
      });
      return;
    }

    renderKakaoMarkers(places, confirmedPlace, filterCategory);
  }

  function getConfirmedPlaceIds(meeting = currentMeeting) {
    const ids = new Set();
    if (!meeting) return ids;
    if (Array.isArray(meeting.confirmed_schedule)) {
      meeting.confirmed_schedule.forEach(sch => {
        if (sch && sch.place_id) ids.add(sch.place_id);
      });
    }
    if (meeting.confirmed_place && meeting.confirmed_place.id) {
      ids.add(meeting.confirmed_place.id);
    }
    if (Array.isArray(meeting.candidate_places)) {
      meeting.candidate_places.forEach(p => {
        if (p && p.is_confirmed) ids.add(p.id);
      });
    }
    return ids;
  }

  function getConfirmedPlaces(meeting = currentMeeting) {
    if (!meeting) return [];
    const confirmedIds = getConfirmedPlaceIds(meeting);
    const result = [];
    const seen = new Set();

    // 1. meeting.confirmed_place
    if (meeting.confirmed_place && meeting.confirmed_place.id) {
      result.push(meeting.confirmed_place);
      seen.add(meeting.confirmed_place.id);
    }

    // 2. candidate_places 중 확정된 장소
    (meeting.candidate_places || []).forEach(p => {
      if ((p.is_confirmed || confirmedIds.has(p.id)) && !seen.has(p.id)) {
        result.push(p);
        seen.add(p.id);
      }
    });

    // 3. confirmed_schedule 에 포함된 장소
    if (Array.isArray(meeting.confirmed_schedule)) {
      meeting.confirmed_schedule.forEach(sch => {
        if (sch && sch.place_id && !seen.has(sch.place_id)) {
          const matched = (meeting.candidate_places || []).find(p => p.id === sch.place_id);
          if (matched) {
            result.push(matched);
          } else if (sch.place_name) {
            result.push({
              id: sch.place_id,
              place_name: sch.place_name,
              category: sch.category || '🍽️ 식사',
              memo: sch.memo || ''
            });
          }
          seen.add(sch.place_id);
        }
      });
    }

    return result;
  }

  function renderKakaoMarkers(places, confirmedPlace, filterCategory = activeCategory) {
    if (!map || !window.kakao || !window.kakao.maps) return;

    // 기존 오버레이 및 팝업 초기화
    kakaoOverlays.forEach(ov => {
      try { ov.setMap(null); } catch (e) {}
    });
    kakaoOverlays = [];
    if (activePopupOverlay) {
      try { activePopupOverlay.setMap(null); } catch (e) {}
      activePopupOverlay = null;
    }
    Object.keys(placeMarkers).forEach(k => delete placeMarkers[k]);

    const confirmedPlaceIds = getConfirmedPlaceIds(currentMeeting);
    let targetPlaces = places || [];
    if (filterCategory && filterCategory !== 'ALL') {
      targetPlaces = targetPlaces.filter(p => (p.category || '기타') === filterCategory);
    }

    if (!targetPlaces || targetPlaces.length === 0) {
      if (mapPlaceCount) mapPlaceCount.textContent = '(0곳)';
      if (!places || places.length === 0) {
        map.setCenter(new window.kakao.maps.LatLng(DEFAULT_MAP_CENTER_LAT, DEFAULT_MAP_CENTER_LNG));
        map.setLevel(DEFAULT_MAP_ZOOM_LEVEL);
      }
      return;
    }

    if (mapPlaceCount) {
      mapPlaceCount.textContent = `(${targetPlaces.length}곳)`;
    }

    const stepSymbols = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
    const schedulePlacesMap = {};
    const scheduleStepNumMap = {};
    if (currentMeeting && currentMeeting.confirmed_schedule) {
      currentMeeting.confirmed_schedule.forEach((sch, i) => {
        if (sch.place_id) {
          schedulePlacesMap[sch.place_id] = sch.round_title || `${i + 1}차`;
          scheduleStepNumMap[sch.place_id] = stepSymbols[i] || `${i + 1}`;
        }
      });
    }

    const bounds = new window.kakao.maps.LatLngBounds();
    let validCoordCount = 0;

    targetPlaces.forEach(place => {
      const rawLat = place.lat || place.y || place.latitude;
      const rawLng = place.lng || place.x || place.longitude;
      if (rawLat && rawLng) {
        const latNum = parseFloat(rawLat);
        const lngNum = parseFloat(rawLng);
        if (isNaN(latNum) || isNaN(lngNum)) return;

        const pos = new window.kakao.maps.LatLng(latNum, lngNum);
        bounds.extend(pos);
        validCoordCount++;

        const theme = getCategoryTheme(place.category || '기타');
        const schTitle = schedulePlacesMap[place.id];
        const stepNum = scheduleStepNumMap[place.id];
        const isConfirmed = confirmedPlaceIds.has(place.id) || !!schTitle || (confirmedPlace && confirmedPlace.id === place.id);
        const pinColor = isConfirmed ? '#F59E0B' : (theme.pin || '#6366F1');

        // 핀 UI 엘리먼트 생성
        const pinWrap = document.createElement('div');
        pinWrap.className = 'kakao-pin-container';
        pinWrap.style.cursor = 'pointer';

        if (isConfirmed) {
          // 확정된 장소: 황금빛(Gold) 핀 + 상단 미니 왕관
          pinWrap.innerHTML = `
            <div class="clean-map-pin pin-confirmed" style="position: relative; width: 30px; height: 38px; filter: drop-shadow(0 3px 8px rgba(245, 158, 11, 0.7));">
              <div style="position: absolute; top: -12px; left: 50%; transform: translateX(-50%); font-size: 13px; line-height: 1; pointer-events: none;">👑</div>
              <svg width="30" height="38" viewBox="0 0 30 38" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="goldGrad_${place.id}" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#FDE047"/>
                    <stop offset="45%" stop-color="#F59E0B"/>
                    <stop offset="100%" stop-color="#D97706"/>
                  </linearGradient>
                </defs>
                <path d="M15 0C6.716 0 0 6.716 0 15C0 25.5 15 38 15 38C15 38 30 25.5 30 15C30 6.716 23.284 0 15 0Z" fill="url(#goldGrad_${place.id})" stroke="#FFFFFF" stroke-width="2"/>
                <circle cx="15" cy="14.5" r="6.5" fill="#FFFFFF"/>
                <circle cx="15" cy="14.5" r="4.5" fill="#F59E0B"/>
                <polygon points="15,11.2 16.1,13.5 18.6,13.8 16.8,15.5 17.3,18 15,16.7 12.7,18 13.2,15.5 11.4,13.8 13.9,13.5" fill="#FFFFFF"/>
              </svg>
            </div>
          `;
        } else {
          // 일반 후보 장소 핀
          pinWrap.innerHTML = `
            <div class="clean-map-pin" style="position: relative; width: 28px; height: 36px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.32));">
              <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="${pinColor}" stroke="#FFFFFF" stroke-width="1.8"/>
                <circle cx="14" cy="13.5" r="5" fill="#FFFFFF"/>
              </svg>
            </div>
          `;
        }

        const pinOverlay = new window.kakao.maps.CustomOverlay({
          position: pos,
          content: pinWrap,
          xAnchor: 0.5,
          yAnchor: 1.0,
          zIndex: isConfirmed ? 60 : 10
        });
        pinOverlay.setMap(map);
        kakaoOverlays.push(pinOverlay);

        // 팝업 오버레이 엘리먼트 생성
        const popupWrap = document.createElement('div');
        popupWrap.className = 'kakao-map-popup-wrap';
        popupWrap.style.cssText = 'position: relative; padding-bottom: 44px; pointer-events: auto;';

        // 현재 활성 투표 정보 조회하여 지도 팝업에서 바로 투표할 수 있도록 지원
        if (isConfirmed) {
          popupWrap.innerHTML = `
            <div class="kakao-map-popup" style="position: relative; background: #ffffff; padding: 11px 14px; border-radius: 12px; box-shadow: 0 6px 20px rgba(245, 158, 11, 0.28), 0 2px 8px rgba(0,0,0,0.1); border: 2px solid #F59E0B; font-size: 0.88rem; min-width: 165px; line-height: 1.4;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 4px;">
                <span style="display: inline-flex; align-items: center; gap: 4px; background: #FEF3C7; color: #92400E; font-size: 0.74rem; font-weight: 700; padding: 2px 8px; border-radius: 12px; border: 1px solid #FDE68A;">
                  👑 확정 장소 ${schTitle ? `[${escapeHtml(schTitle)}]` : ''}
                </span>
                <button type="button" class="kakao-popup-close-btn" style="background: none; border: none; font-size: 14px; cursor: pointer; color: #94A3B8; padding: 0; line-height: 1;" aria-label="닫기">✕</button>
              </div>
              <div style="font-weight: 800; color: #1F2937; margin-bottom: 2px; font-size: 0.95rem;">
                ${escapeHtml(place.place_name)}
              </div>
              <div style="font-size: 0.78rem; color: #D97706; font-weight: 700;">
                ${escapeHtml(place.category || '기타')} · 👍 ${place.vote_count || 0}표
              </div>
              ${place.memo ? `<div style="font-size: 0.75rem; color: #6B7280; margin-top: 4px; border-top: 1px dashed #E5E7EB; padding-top: 4px;">📝 ${escapeHtml(place.memo)}</div>` : ''}
              <div style="position: absolute; bottom: -6px; left: 50%; transform: translateX(-50%) rotate(45deg); width: 10px; height: 10px; background: #ffffff; border-right: 2px solid #F59E0B; border-bottom: 2px solid #F59E0B;"></div>
            </div>
          `;
        } else {
          popupWrap.innerHTML = `
            <div class="kakao-map-popup" style="position: relative; background: #ffffff; padding: 10px 14px; border-radius: 10px; box-shadow: 0 4px 16px rgba(0,0,0,0.2); border: 1px solid #E2E8F0; font-size: 0.88rem; min-width: 150px; line-height: 1.4;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
                <div style="font-weight: 800; color: #1F2937; margin-bottom: 2px;">
                  ${escapeHtml(place.place_name)}
                </div>
                <button type="button" class="kakao-popup-close-btn" style="background: none; border: none; font-size: 14px; cursor: pointer; color: #94A3B8; padding: 0; line-height: 1;" aria-label="닫기">✕</button>
              </div>
              <div style="font-size: 0.78rem; color: ${theme.pin}; font-weight: 600;">
                ${escapeHtml(place.category || '기타')} · 👍 ${place.vote_count || 0}표
              </div>
              ${place.memo ? `<div style="font-size: 0.75rem; color: #6B7280; margin-top: 4px; border-top: 1px dashed #E5E7EB; padding-top: 4px;">📝 ${escapeHtml(place.memo)}</div>` : ''}
              <div style="position: absolute; bottom: -6px; left: 50%; transform: translateX(-50%) rotate(45deg); width: 10px; height: 10px; background: #ffffff; border-right: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0;"></div>
            </div>
          `;
        }

        const popupOverlay = new window.kakao.maps.CustomOverlay({
          position: pos,
          content: popupWrap,
          xAnchor: 0.5,
          yAnchor: 1.0,
          zIndex: 100
        });

        const closeBtn = popupWrap.querySelector('.kakao-popup-close-btn');
        if (closeBtn) {
          closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            popupOverlay.setMap(null);
            if (activePopupOverlay === popupOverlay) activePopupOverlay = null;
          });
        }

        function openThisPopup() {
          if (activePopupOverlay && activePopupOverlay !== popupOverlay) {
            activePopupOverlay.setMap(null);
          }
          popupOverlay.setMap(map);
          activePopupOverlay = popupOverlay;
        }

        pinWrap.addEventListener('click', (e) => {
          e.stopPropagation();
          openThisPopup();
          map.panTo(pos);
        });

        placeMarkers[place.id] = {
          overlay: pinOverlay,
          popup: popupOverlay,
          position: pos,
          pinWrap: pinWrap,
          openPopup: () => {
            openThisPopup();
          }
        };
      }
    });

    if (validCoordCount > 0) {
      try {
        fitMapToPlaces(targetPlaces, filterCategory);
      } catch (e) {
        console.log('Kakao Map fitMapToPlaces error:', e);
      }
    }
  }

  // --- 지도 공유 텍스트에서 순수 URL 및 장소명 추출 헬퍼 ---
  function extractMapInfo(rawText) {
    if (!rawText) return { url: '', placeName: '' };
    const text = String(rawText).trim();

    // 1. 순수 URL 추출 (https:// 또는 http:// 시작)
    const urlMatch = text.match(/(https?:\/\/[^\s]+)/i);
    const pureUrl = urlMatch ? urlMatch[1] : '';

    // 2. 장소명 힌트 추출 ([네이버지도] 장소명, [네이버 지도] 장소명, [카카오맵] 장소명 등)
    let extractedName = '';
    const prefixMatch = text.match(/\[(?:네이버\s*지도|네이버지도|카카오맵|카카오\s*맵)\]\s*([^https?\n\r]+?)(?=\s*https?:|$)/i);
    if (prefixMatch && prefixMatch[1]) {
      extractedName = prefixMatch[1].trim();
    } else if (pureUrl && text.indexOf(pureUrl) > 0) {
      // URL 앞에 장소명이 있는 경우: "풍미연 https://..."
      const beforeText = text.substring(0, text.indexOf(pureUrl)).replace(/\[.*?\]/g, '').trim();
      if (beforeText.length > 0 && beforeText.length < 50) {
        extractedName = beforeText;
      }
    }

    if (extractedName) {
      extractedName = extractedName.replace(/^[:|\-·\s]+|[:|\-·\s]+$/g, '').trim();
    }

    return { url: pureUrl, placeName: extractedName };
  }

  // 모바일 공유 링크(예: [네이버지도] ...) 붙여넣기 및 입력 자동 정제
  if (urlInput) {
    urlInput.addEventListener('paste', (e) => {
      const pastedText = (e.clipboardData || window.clipboardData)?.getData('text') || '';
      if (!pastedText) return;

      const { url, placeName } = extractMapInfo(pastedText);
      if (url) {
        e.preventDefault();
        urlInput.value = url;

        if (placeName && placeNameInput && !placeNameInput.value.trim()) {
          placeNameInput.value = placeName;
          showToast(`장소명 "${placeName}" 및 순수 링크가 자동 입력되었습니다.`);
        } else {
          showToast('링크 앞의 문구를 제외하고 깔끔한 URL만 입력했습니다.');
        }

        setTimeout(() => {
          if (parseUrlBtn && !parseUrlBtn.disabled) {
            parseUrlBtn.click();
          }
        }, 120);
      }
    });

    urlInput.addEventListener('input', () => {
      const val = urlInput.value;
      if (val && (val.includes('[네이버') || val.includes('[카카오') || (val.includes('http') && !val.startsWith('http')))) {
        const { url, placeName } = extractMapInfo(val);
        if (url) {
          urlInput.value = url;
          if (placeName && placeNameInput && !placeNameInput.value.trim()) {
            placeNameInput.value = placeName;
          }
        }
      }
    });
  }

  // --- 네이버 / 카카오 URL 분석: 장소명 정확히 추출 ---
  parseUrlBtn.addEventListener('click', async () => {
    let raw = urlInput.value.trim();
    if (!raw) {
      showToast('네이버 또는 카카오 지도 링크를 입력해 주세요.');
      urlInput.focus();
      return;
    }

    const { url: cleanUrl, placeName: hintName } = extractMapInfo(raw);
    const url = cleanUrl || raw;
    urlInput.value = url;
    if (hintName && placeNameInput && !placeNameInput.value.trim()) {
      placeNameInput.value = hintName;
    }

    urlStatusMsg.style.display = 'block';
    urlStatusMsg.style.color = 'var(--text-muted)';
    urlStatusMsg.textContent = '⏳ 링크에서 정확한 장소명을 추출 중입니다...';
    parseUrlBtn.disabled = true;

    try {
      const res = await fetch('/api/parse-place-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: raw })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        placeNameInput.value = data.place_name || hintName || '';
        if (data.lat && data.lng) {
          placeLat.value = data.lat;
          placeLng.value = data.lng;
        }
        placeSourceUrl.value = url;

        urlStatusMsg.style.color = 'var(--secondary)';
        urlStatusMsg.textContent = `✅ "${placeNameInput.value}"이(가) 장소 이름에 자동 입력되었습니다!`;
        showToast('장소 이름이 정확히 입력되었습니다.');
        placeNameInput.focus();
      } else {
        if (hintName && !placeNameInput.value.trim()) {
          placeNameInput.value = hintName;
          placeSourceUrl.value = url;
          urlStatusMsg.style.color = 'var(--secondary)';
          urlStatusMsg.textContent = `✅ "${hintName}"이(가) 장소 이름에 자동 입력되었습니다!`;
          showToast('장소명이 링크에서 추출되어 자동 입력되었습니다.');
        } else {
          urlStatusMsg.style.color = 'var(--danger)';
          urlStatusMsg.textContent = `⚠️ ${data.message || '가져오기에 실패했습니다. 장소 이름을 직접 적어주세요.'}`;
        }
      }
    } catch (err) {
      if (hintName && !placeNameInput.value.trim()) {
        placeNameInput.value = hintName;
        placeSourceUrl.value = url;
        urlStatusMsg.style.color = 'var(--secondary)';
        urlStatusMsg.textContent = `✅ "${hintName}"이(가) 장소 이름에 자동 입력되었습니다!`;
      } else {
        urlStatusMsg.style.color = 'var(--danger)';
        urlStatusMsg.textContent = '⚠️ 네트워크 오류가 발생했습니다. 장소 이름을 직접 적어주세요.';
      }
    } finally {
      parseUrlBtn.disabled = false;
    }
  });

  // --- 새 카테고리 추가 토글 ---
  toggleCustomCategoryBtn.addEventListener('click', () => {
    const isHidden = customCategoryGroup.style.display === 'none';
    customCategoryGroup.style.display = isHidden ? 'block' : 'none';
    if (isHidden) {
      customCategoryInput.focus();
    }
  });

  addCategoryConfirmBtn.addEventListener('click', async () => {
    const newCat = customCategoryInput.value.trim();
    if (!newCat) {
      showToast('추가할 유형 이름을 입력해 주세요.');
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: newCat })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        customCategoryInput.value = '';
        customCategoryGroup.style.display = 'none';
        showToast(`"${newCat}" 유형이 추가되었습니다.`);
        await loadMeetingData();
        categorySelect.value = newCat;
      } else {
        showToast(data.message || '유형 추가에 실패했습니다.');
      }
    } catch (err) {
      showToast('유형 추가 중 오류가 발생했습니다.');
    }
  });

  // [REQ-G01] 게스트/회원 입장 검증 모달 열기/닫기 및 핸들러
  const tabMemberChoiceBtn = document.getElementById('tabMemberChoiceBtn');
  const tabGuestChoiceBtn = document.getElementById('tabGuestChoiceBtn');
  const sectionMemberEntry = document.getElementById('sectionMemberEntry');
  const sectionGuestEntry = document.getElementById('sectionGuestEntry');
  const memberLoggedInView = document.getElementById('memberLoggedInView');
  const memberLoggedOutView = document.getElementById('memberLoggedOutView');
  const memberNickDisplay = document.getElementById('memberNickDisplay');
  const submitMemberAuthBtn = document.getElementById('submitMemberAuthBtn');
  const kakaoLoginAndJoinBtn = document.getElementById('kakaoLoginAndJoinBtn');
  const entryMeetingNameDisplay = document.getElementById('entryMeetingNameDisplay');
  const entryHostNameDisplay = document.getElementById('entryHostNameDisplay');
  const entryMeetingTimeDisplay = document.getElementById('entryMeetingTimeDisplay');

  function updateEntryModalMeetingInfo() {
    if (currentMeeting) {
      if (entryMeetingNameDisplay) entryMeetingNameDisplay.textContent = currentMeeting.meeting_name || '모임 초대장';
      if (entryHostNameDisplay) entryHostNameDisplay.textContent = currentMeeting.host_name || '주최자';
      if (entryMeetingTimeDisplay) entryMeetingTimeDisplay.textContent = currentMeeting.meeting_time || '일정 조율 중';
    }
  }

  function switchToMemberTab() {
    if (tabMemberChoiceBtn) {
      tabMemberChoiceBtn.style.background = 'white';
      tabMemberChoiceBtn.style.color = '#4F46E5';
      tabMemberChoiceBtn.style.fontWeight = '800';
      tabMemberChoiceBtn.style.boxShadow = '0 2px 4px rgba(0,0,0,0.08)';
    }
    if (tabGuestChoiceBtn) {
      tabGuestChoiceBtn.style.background = 'transparent';
      tabGuestChoiceBtn.style.color = '#64748B';
      tabGuestChoiceBtn.style.fontWeight = '700';
      tabGuestChoiceBtn.style.boxShadow = 'none';
    }
    if (sectionMemberEntry) sectionMemberEntry.style.display = 'block';
    if (sectionGuestEntry) sectionGuestEntry.style.display = 'none';
  }

  function switchToGuestTab() {
    if (tabGuestChoiceBtn) {
      tabGuestChoiceBtn.style.background = 'white';
      tabGuestChoiceBtn.style.color = '#4F46E5';
      tabGuestChoiceBtn.style.fontWeight = '800';
      tabGuestChoiceBtn.style.boxShadow = '0 2px 4px rgba(0,0,0,0.08)';
    }
    if (tabMemberChoiceBtn) {
      tabMemberChoiceBtn.style.background = 'transparent';
      tabMemberChoiceBtn.style.color = '#64748B';
      tabMemberChoiceBtn.style.fontWeight = '700';
      tabMemberChoiceBtn.style.boxShadow = 'none';
    }
    if (sectionGuestEntry) sectionGuestEntry.style.display = 'block';
    if (sectionMemberEntry) sectionMemberEntry.style.display = 'none';
    setTimeout(() => {
      if (guestAuthNicknameInput && !guestAuthNicknameInput.value) {
        guestAuthNicknameInput.focus();
      } else if (guestAuthPasswordInput) {
        guestAuthPasswordInput.focus();
      }
    }, 100);
  }

  if (tabMemberChoiceBtn) tabMemberChoiceBtn.addEventListener('click', switchToMemberTab);
  if (tabGuestChoiceBtn) tabGuestChoiceBtn.addEventListener('click', switchToGuestTab);

  function openGuestAuthModal() {
    if (!guestAuthModal) return;
    updateEntryModalMeetingInfo();

    if (guestAuthError) {
      guestAuthError.style.display = 'none';
      guestAuthError.textContent = '';
    }
    if (guestAuthPasswordInput) {
      guestAuthPasswordInput.value = '';
    }
    if (guestAuthNicknameInput) {
      const savedNick = (localStorage.getItem('voter_name') || '').trim();
      guestAuthNicknameInput.value = savedNick;
    }

    // 카카오 로그인 회원 여부 점검
    const savedKakao = JSON.parse(localStorage.getItem('allmeet_kakao_user') || 'null');
    if (savedKakao && savedKakao.nickname) {
      if (memberLoggedInView) memberLoggedInView.style.display = 'block';
      if (memberLoggedOutView) memberLoggedOutView.style.display = 'none';
      if (memberNickDisplay) memberNickDisplay.textContent = savedKakao.nickname;
    } else {
      if (memberLoggedInView) memberLoggedInView.style.display = 'none';
      if (memberLoggedOutView) memberLoggedOutView.style.display = 'block';
    }

    switchToMemberTab();
    guestAuthModal.style.display = 'flex';
  }

  // 카카오 회원으로 입장 버튼 클릭
  if (submitMemberAuthBtn) {
    submitMemberAuthBtn.addEventListener('click', async () => {
      const savedKakao = JSON.parse(localStorage.getItem('allmeet_kakao_user') || 'null');
      const nick = (savedKakao && savedKakao.nickname) ? savedKakao.nickname : '회원';
      
      submitMemberAuthBtn.disabled = true;
      submitMemberAuthBtn.textContent = '입장 중...';

      try {
        if (savedKakao && savedKakao.id) {
          await fetch(`/api/meetings/${MEETING_ID}/join_request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: savedKakao.id,
              nickname: nick
            })
          });
        }
      } catch (err) {}

      localStorage.setItem(`allmeet_verified_${MEETING_ID}`, 'true');
      localStorage.setItem('voter_name', nick);

      if (guestAuthModal) guestAuthModal.style.display = 'none';
      showToast(`🎉 "${nick}"님, 카카오 회원으로 입장하셨습니다!`);
      if (currentMeeting) {
        renderUI(currentMeeting);
      }
    });
  }

  // 카카오 1초 로그인하고 참여하기 버튼 클릭
  if (kakaoLoginAndJoinBtn) {
    kakaoLoginAndJoinBtn.addEventListener('click', () => {
      kakaoLoginAndJoinBtn.disabled = true;
      kakaoLoginAndJoinBtn.innerHTML = '⏳ 카카오 연결 중...';
      showToast('💬 카카오 로그인 페이지로 이동합니다...');
      window.location.href = `/api/auth/kakao/login?next=/m/${MEETING_ID}`;
    });
  }

  async function handleGuestAuthSubmit() {
    const password = (guestAuthPasswordInput ? guestAuthPasswordInput.value.trim() : '');
    const nickname = (guestAuthNicknameInput ? guestAuthNicknameInput.value.trim() : '');

    if (!nickname || nickname.length < 2 || nickname.length > 10) {
      if (guestAuthError) {
        guestAuthError.textContent = '참여자 닉네임은 2자 이상 10자 이하로 입력해 주세요.';
        guestAuthError.style.display = 'block';
      }
      if (guestAuthNicknameInput) guestAuthNicknameInput.focus();
      return;
    }

    if (!password) {
      if (guestAuthError) {
        guestAuthError.textContent = '방 비밀번호(PIN)를 입력해 주세요. (기본: 1234)';
        guestAuthError.style.display = 'block';
      }
      if (guestAuthPasswordInput) guestAuthPasswordInput.focus();
      return;
    }

    if (submitGuestAuthBtn) {
      submitGuestAuthBtn.disabled = true;
      submitGuestAuthBtn.textContent = '참여 확인 중...';
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/verify_password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        if (guestAuthError) {
          guestAuthError.textContent = data.error || '비밀번호가 일치하지 않습니다. 초대장의 비밀번호(기본: 1234)를 확인해 주세요.';
          guestAuthError.style.display = 'block';
        }
        if (submitGuestAuthBtn) {
          submitGuestAuthBtn.disabled = false;
          submitGuestAuthBtn.textContent = '🚀 비회원으로 모임방 입장하기';
        }
        return;
      }

      // 검증 성공 기록
      localStorage.setItem(`allmeet_verified_${MEETING_ID}`, 'true');
      localStorage.setItem('voter_name', nickname);

      if (guestAuthModal) guestAuthModal.style.display = 'none';
      showToast(`🎉 "${nickname}"님, 비회원으로 입장하셨습니다!`);
      if (currentMeeting) {
        renderUI(currentMeeting);
      }
    } catch (e) {
      if (guestAuthError) {
        guestAuthError.textContent = '서버 연결에 실패했습니다. 다시 시도해 주세요.';
        guestAuthError.style.display = 'block';
      }
    } finally {
      if (submitGuestAuthBtn) {
        submitGuestAuthBtn.disabled = false;
        submitGuestAuthBtn.textContent = '🚀 비회원으로 모임방 입장하기';
      }
    }
  }

  if (submitGuestAuthBtn) {
    submitGuestAuthBtn.addEventListener('click', handleGuestAuthSubmit);
  }
  if (guestAuthPasswordInput) {
    guestAuthPasswordInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (guestAuthNicknameInput && !guestAuthNicknameInput.value.trim()) {
          guestAuthNicknameInput.focus();
        } else {
          handleGuestAuthSubmit();
        }
      }
    });
  }
  if (guestAuthNicknameInput) {
    guestAuthNicknameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleGuestAuthSubmit();
      }
    });
  }

  // --- 데이터 로드 ---
  async function loadMeetingData() {
    if (loadingState) loadingState.style.display = 'flex';
    if (errorState) errorState.style.display = 'none';

    try {
      const headers = {
        'X-Participant-Id': participantId
      };
      if (hostToken) {
        headers['X-Host-Token'] = hostToken;
      }

      const res = await fetch(`/api/meetings/${MEETING_ID}`, { headers });
      if (!res.ok) throw new Error('Failed to load');

      const data = await res.json();
      currentMeeting = data.meeting;

      // 1. 카카오 로그인 유저 판별 및 주최자 자동 인가
      let kakaoUser = null;
      try {
        kakaoUser = JSON.parse(localStorage.getItem('allmeet_kakao_user') || 'null');
      } catch (e) {}

      if (kakaoUser && kakaoUser.id && currentMeeting.host_user_id && (String(kakaoUser.id) === String(currentMeeting.host_user_id))) {
        currentMeeting.is_host = true;
        if (currentMeeting.host_token) {
          hostToken = currentMeeting.host_token;
          localStorage.setItem(`host_token_${MEETING_ID}`, hostToken);
        }
      }

      if (currentMeeting && currentMeeting.host_token && !hostToken) {
        hostToken = currentMeeting.host_token;
      }
      
      const isActuallyHost = Boolean((currentMeeting && currentMeeting.is_host) || hostToken);
      if (!activeRoleMode) {
        activeRoleMode = isActuallyHost ? 'host' : 'guest';
      }

      // 2. 모임 입장 검증 여부 결정 (회원/비회원 게이트웨이)
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('member_joined') === '1') {
        localStorage.setItem(`allmeet_verified_${MEETING_ID}`, 'true');
        if (kakaoUser && kakaoUser.nickname) {
          localStorage.setItem('voter_name', kakaoUser.nickname);
        }
      }

      const isActuallyHost = Boolean((currentMeeting && currentMeeting.is_host) || hostToken);
      const isAlreadyVerified = (localStorage.getItem(`allmeet_verified_${MEETING_ID}`) === 'true');

      if (!isActuallyHost && !isAlreadyVerified) {
        // 호스트가 아니고 아직 모임 입장(회원/비회원) 선택 및 검증을 거치지 않음 -> 게이트웨이 화면 표출
        openGuestAuthModal();
      } else {
        if (guestAuthModal) guestAuthModal.style.display = 'none';
      }

      // 회원이 로그인된 상태에서 링크로 들어왔을 때, 서버 DB에 자동 멤버 등록 및 동기화
      if (kakaoUser && kakaoUser.id && (isGuestVerified || isActuallyHost)) {
        try {
          fetch(`/api/meetings/${MEETING_ID}/join_request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: kakaoUser.id,
              nickname: kakaoUser.nickname || (localStorage.getItem('voter_name') || '참여자')
            })
          }).catch(() => {});
        } catch (e) {}
      }

      // 나의 최근 모임 목록에 자동 동기화 (주최자 vs 참여자 구분 저장)
      try {
        let recents = JSON.parse(localStorage.getItem('allmeet_recent_meetings') || '[]');
        const existing = recents.find(m => m.id === MEETING_ID);
        const isHostMeeting = isActuallyHost;
        recents = recents.filter(m => m.id !== MEETING_ID);
        recents.unshift({
          id: MEETING_ID,
          name: currentMeeting.meeting_name || (existing ? existing.name : '모임'),
          hostToken: isHostMeeting ? hostToken : (existing ? existing.hostToken : null),
          role: isHostMeeting ? 'host' : 'guest',
          isHost: isHostMeeting,
          createdAt: (existing && existing.createdAt) || new Date().toISOString()
        });
        localStorage.setItem('allmeet_recent_meetings', JSON.stringify(recents.slice(0, 20)));
      } catch (e) {}

      renderUI(currentMeeting);
      if (activeRoleMode === 'guest' && isGuestVerified && !(localStorage.getItem('voter_name') || '').trim()) {
        setTimeout(() => {
          openGuestNicknameModal();
        }, 300);
      }
      if (loadingState) loadingState.style.display = 'none';
      if (mainContent) mainContent.style.display = 'flex';
      switchViewMode(currentViewMode);
      if (typeof loadDatePollData === 'function') {
        try {
          await loadDatePollData();
        } catch (e) {}
      }
      checkPendingActionsAndNotify(currentMeeting);

      if (map) {
        setTimeout(() => relayoutMap(), 100);
      }
    } catch (err) {
      console.error('loadMeetingData error:', err);
      if (loadingState) loadingState.style.display = 'none';
      if (mainContent) mainContent.style.display = 'none';
      if (errorState) errorState.style.display = 'block';
    }
  }

  function updateMeetingTitleDisplay(fullName) {
    const raw = (fullName || '').trim();
    if (meetingTitle) {
      meetingTitle.textContent = raw || 'AllMeet';
    }
    const plainName = raw.replace(EMOJI_PREFIX_REGEX, '').trim();
    document.title = `${plainName || raw || 'AllMeet'} - AllMeet`;

    // 활성 모임 이모티콘 칩 하이라이트 동기화
    const emojiMatch = raw.match(EMOJI_PREFIX_REGEX);
    const activeEmoji = emojiMatch ? emojiMatch[0].trim() : '';
    const allEmojiChips = document.querySelectorAll('#meetingEmojiSection .title-emoji-chip');
    allEmojiChips.forEach(chip => {
      const chipEmoji = chip.getAttribute('data-emoji');
      if (activeEmoji && chipEmoji === activeEmoji) {
        chip.classList.add('active');
        chip.style.borderColor = '#4F46E5';
        chip.style.background = '#EEF2FF';
        chip.style.color = '#4F46E5';
        chip.style.fontWeight = '700';
      } else {
        chip.classList.remove('active');
        chip.style.borderColor = '#E2E8F0';
        chip.style.background = '#FFFFFF';
        chip.style.color = '#334155';
        chip.style.fontWeight = '600';
      }
    });
  }

  function updateRoleViewSwitcherUI() {
    const isRealHost = !!(currentMeeting && currentMeeting.is_host);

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

    if (guestPreviewBanner) {
      guestPreviewBanner.style.display = 'none';
    }

    const roleCompactHostBtn = document.getElementById('roleCompactHostBtn');
    const roleCompactGuestBtn = document.getElementById('roleCompactGuestBtn');
    if (roleCompactHostBtn && roleCompactGuestBtn) {
      if (activeRoleMode === 'host') {
        roleCompactHostBtn.style.background = '#4F46E5';
        roleCompactHostBtn.style.color = '#FFFFFF';
        roleCompactGuestBtn.style.background = 'transparent';
        roleCompactGuestBtn.style.color = '#64748B';
      } else {
        roleCompactGuestBtn.style.background = '#4F46E5';
        roleCompactGuestBtn.style.color = '#FFFFFF';
        roleCompactHostBtn.style.background = 'transparent';
        roleCompactHostBtn.style.color = '#64748B';
      }
    }
    if (guestNoticeBanner) {
      guestNoticeBanner.style.display = (activeRoleMode === 'guest') ? 'block' : 'none';
      if (activeRoleMode === 'guest') {
        const guestNick = (localStorage.getItem('voter_name') || '').trim();
        if (guestBannerNickSpan) {
          guestBannerNickSpan.textContent = guestNick || '미등록 (설정 필요)';
          guestBannerNickSpan.style.color = guestNick ? 'var(--primary)' : '#DC2626';
        }
      }
    }
  }

  function renderUI(meeting) {
    updateRoleViewSwitcherUI();
    const isHost = isHostModeActive();

    updateMeetingTitleDisplay(meeting.meeting_name);

    const meetingTimeSub = document.getElementById('meetingTimeSub');
    if (meetingTimeSub) {
      meetingTimeSub.textContent = meeting.meeting_time ? `📅 일시: ${meeting.meeting_time}` : '📅 일시: 미정';
    }

    const hostDisplayName = (meeting.host_name || (meeting.is_host ? localStorage.getItem('voter_name') : '') || '').trim();

    if (isHost) {
      const displayName = hostDisplayName || '주최자';
      roleBadgeContainer.innerHTML = `
        <button type="button" class="header-profile-chip host-chip" id="hostRoleBadge" title="클릭하여 주최자 닉네임 변경" aria-label="주최자 닉네임 변경">
          <span class="chip-icon">👑</span>
          <span class="chip-name">${escapeHtml(displayName)}</span>
          <svg class="chip-edit-svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
      `;
      const hostRoleBadge = document.getElementById('hostRoleBadge');
      if (hostRoleBadge) {
        hostRoleBadge.onclick = handleHostNicknameChange;
      }
      if (!meeting.host_name && hostDisplayName) {
        syncHostNickname(hostDisplayName);
      }
    } else {
      const guestNick = (localStorage.getItem('voter_name') || '').trim();
      const hostLabel = hostDisplayName ? `<span class="header-host-quiet" title="모임 주최자: ${escapeHtml(hostDisplayName)}">주최: ${escapeHtml(hostDisplayName)}</span>` : '';
      const guestDisplayName = guestNick || '닉네임 등록';
      roleBadgeContainer.innerHTML = `
        <div style="display: flex; align-items: center; gap: 6px;">
          ${hostLabel}
          <button type="button" class="header-profile-chip guest-chip" id="guestRoleBadge" title="클릭하여 내 닉네임 변경" aria-label="내 닉네임 변경">
            <span class="chip-icon">👤</span>
            <span class="chip-name">${escapeHtml(guestDisplayName)}</span>
            <svg class="chip-edit-svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
        </div>
      `;
      const guestRoleBadge = document.getElementById('guestRoleBadge');
      if (guestRoleBadge) {
        guestRoleBadge.onclick = () => openGuestNicknameModal();
      }
    }

    // 주최자 뷰인 경우 웹 입장 PIN 정보 표시
    if (meetingPinBadge) {
      meetingPinBadge.style.display = isHost ? 'inline-flex' : 'none';
      if (displayMeetingPinText) {
        displayMeetingPinText.textContent = (meeting && meeting.password) ? meeting.password : '1234';
      }
    }

    if (openTitleEditBtn) {
      openTitleEditBtn.style.display = 'none';
    }
    if (openTimeEditBtn) {
      openTimeEditBtn.style.display = 'none';
    }
    if (manageCategoriesBtn) {
      manageCategoriesBtn.style.display = isHost ? 'inline-flex' : 'none';
    }
    if (manageCategoriesFromFormBtn) {
      manageCategoriesFromFormBtn.style.display = isHost ? 'inline-flex' : 'none';
    }

    if (voterCountBadge) {
      voterCountBadge.textContent = `${meeting.total_voters || 0}명 참여`;
    }
    if (placesCountBadge) {
      placesCountBadge.textContent = `${(meeting.candidate_places || []).length}곳 등록됨`;
    }
    if (tabPlacesCountBadge) {
      tabPlacesCountBadge.textContent = `${(meeting.candidate_places || []).length}`;
    }

    populateCategories(meeting.categories || []);
    populateMapCategoryFilter(meeting.categories || [], meeting.candidate_places || []);

    const isConfirmed = (meeting.status === 'confirmed');
    if (confirmedBanner) {
      confirmedBanner.style.display = 'none';
    }
    if (addPlaceCard) {
      addPlaceCard.style.display = 'block';
    }

    updateMapMarkers(meeting.candidate_places || [], meeting.confirmed_place, activeCategory);
    renderCategoryTabs(meeting.categories || [], meeting.candidate_places || []);
    renderFilteredPlaces();
    renderVotingSection(meeting);
    renderConfirmSection(meeting);

    // 화면 최초 진입 시 등록된 모든 장소 후보가 지도 한눈에 쏙 들어오도록 자동 모아보기 실행
    setTimeout(() => {
      relayoutMap();
      fitMapToPlaces(meeting.candidate_places || [], 'ALL');
    }, 300);
    setTimeout(() => {
      relayoutMap();
      fitMapToPlaces(meeting.candidate_places || [], 'ALL');
    }, 700);

    // 일정 조율 탭 활성화 및 상태 반영
    if (meeting.is_date_poll) {
      if (tabBtnSchedule) tabBtnSchedule.style.display = 'flex';
      if (tabScheduleFlowArrow) tabScheduleFlowArrow.style.display = 'flex';
      const isDateConfirmed = meeting.date_poll && meeting.date_poll.status === 'CONFIRMED';
      if (tabScheduleBadge) {
        tabScheduleBadge.style.display = 'inline-block';
        tabScheduleBadge.textContent = isDateConfirmed ? '확정' : '투표';
        tabScheduleBadge.style.background = isDateConfirmed ? '#10B981' : '#4F46E5';
      }
      if (!window.location.hash && currentViewMode !== 'recommend') {
        switchViewMode('recommend');
      }
      if (typeof loadDatePollData === 'function') {
        loadDatePollData();
      }
    } else {
      if (tabBtnSchedule) tabBtnSchedule.style.display = 'none';
      if (tabScheduleFlowArrow) tabScheduleFlowArrow.style.display = 'none';
    }
  }

  function selectCategory(cat) {
    activeCategory = cat;
    if (mapCategoryFilter) mapCategoryFilter.value = cat;
    updateActiveTab();
    renderFilteredPlaces();
    if (currentMeeting) {
      updateMapMarkers(currentMeeting.candidate_places, currentMeeting.confirmed_place, activeCategory);
    }
  }

  function populateMapCategoryFilter(categories, places) {
    if (!mapCategoryFilter) return;
    const currentVal = activeCategory || 'ALL';

    const countMap = {};
    places.forEach(p => {
      const c = p.category || '기타';
      countMap[c] = (countMap[c] || 0) + 1;
    });

    mapCategoryFilter.innerHTML = '';
    const allOpt = new Option(`전체 보기 (${places.length}곳)`, 'ALL');
    mapCategoryFilter.add(allOpt);

    const displayCategories = Array.from(new Set([...categories, ...Object.keys(countMap)]));
    displayCategories.forEach(cat => {
      const count = countMap[cat] || 0;
      if (count > 0 || cat === activeCategory) {
        const opt = new Option(`${cat} (${count}곳)`, cat);
        mapCategoryFilter.add(opt);
      }
    });

    if ([...mapCategoryFilter.options].some(o => o.value === currentVal)) {
      mapCategoryFilter.value = currentVal;
    } else {
      mapCategoryFilter.value = 'ALL';
      activeCategory = 'ALL';
    }
  }

  function populateCategories(categories) {
    const prevVal = categorySelect.value;
    categorySelect.innerHTML = '';
    categories.forEach(cat => {
      const opt = new Option(cat, cat);
      categorySelect.add(opt);
    });
    if (prevVal && categories.includes(prevVal)) {
      categorySelect.value = prevVal;
    }

    modalCategorySelect.innerHTML = '';
    categories.forEach(cat => {
      modalCategorySelect.add(new Option(cat, cat));
    });
  }

  function renderCategoryTabs(categories, places) {
    const countMap = {};
    places.forEach(p => {
      const c = p.category || '기타';
      countMap[c] = (countMap[c] || 0) + 1;
    });

    categoryTabs.innerHTML = '';

    const allTab = document.createElement('div');
    allTab.className = `category-tab ${activeCategory === 'ALL' ? 'active' : ''}`;
    allTab.textContent = `전체 (${places.length})`;
    allTab.dataset.category = 'ALL';
    allTab.addEventListener('click', () => {
      selectCategory('ALL');
    });
    categoryTabs.appendChild(allTab);

    const displayCategories = Array.from(new Set([...categories, ...Object.keys(countMap)]));
    displayCategories.forEach(cat => {
      const count = countMap[cat] || 0;
      if (count > 0 || cat === activeCategory) {
        const tab = document.createElement('div');
        tab.className = `category-tab ${activeCategory === cat ? 'active' : ''}`;
        tab.textContent = `${cat} (${count})`;
        tab.dataset.category = cat;
        tab.addEventListener('click', () => {
          selectCategory(cat);
        });
        categoryTabs.appendChild(tab);
      }
    });
  }

  if (mapCategoryFilter) {
    mapCategoryFilter.addEventListener('change', () => {
      selectCategory(mapCategoryFilter.value);
    });
  }

  if (fitMapBoundsBtn) {
    fitMapBoundsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      fitMapBoundsBtn.style.transform = 'scale(0.92)';
      setTimeout(() => { fitMapBoundsBtn.style.transform = ''; }, 150);

      relayoutMap();
      const currentCat = (mapCategoryFilter && mapCategoryFilter.value) ? mapCategoryFilter.value : 'ALL';
      setTimeout(() => {
        fitMapToPlaces(null, currentCat);
        showToast('🎯 등록된 장소 후보들을 지도 한눈에 모아보았습니다.');
      }, 60);
    });
  }

  const toggleMapExpandBtn = document.getElementById('toggleMapExpandBtn');
  if (toggleMapExpandBtn) {
    toggleMapExpandBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const mapEl = document.getElementById('map');
      if (!mapEl) return;
      mapEl.classList.toggle('map-expanded');
      const isExpanded = mapEl.classList.contains('map-expanded');
      const iconEl = document.getElementById('mapExpandIcon');
      const textEl = document.getElementById('mapExpandText');
      if (iconEl) iconEl.textContent = isExpanded ? '🔼' : '↕️';
      if (textEl) textEl.textContent = isExpanded ? '지도 축소' : '지도 확대';
      setTimeout(() => {
        relayoutMap();
        fitMapToPlaces();
      }, 260);
    });
  }

  function updateActiveTab() {
    document.querySelectorAll('.category-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.category === activeCategory);
    });
  }

  function renderFilteredPlaces() {
    if (!currentMeeting) return;

    let places = currentMeeting.candidate_places || [];
    const confirmedPlaceIds = getConfirmedPlaceIds(currentMeeting);

    if (activeCategory !== 'ALL') {
      places = places.filter(p => (p.category || '기타') === activeCategory);
    }

    placeList.innerHTML = '';
    placeList.classList.toggle('single-category-view', activeCategory !== 'ALL' && places.length > 0);

    if (places.length === 0) {
      emptyPlacesState.style.display = 'flex';
      return;
    }

    emptyPlacesState.style.display = 'none';

    const isConfirmed = (currentMeeting.status === 'confirmed');
    const isHost = isHostModeActive();
    const confirmedPlace = currentMeeting.confirmed_place;
    const confirmedSchedule = currentMeeting.confirmed_schedule || [];
    const myVotedPlaceId = localStorage.getItem(`voted_place_${MEETING_ID}`);

    // 시간표에 포함된 장소 매핑
    const schedulePlacesMap = {};
    const scheduleStepNumMap = {};
    const stepSymbols = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
    confirmedSchedule.forEach((sch, i) => {
      if (sch.place_id) {
        schedulePlacesMap[sch.place_id] = sch.round_title || `${i + 1}차`;
        scheduleStepNumMap[sch.place_id] = stepSymbols[i] || `${i + 1}`;
      }
    });

    function createPlaceCard(place) {
      const schTitle = schedulePlacesMap[place.id];
      const stepNum = scheduleStepNumMap[place.id];
      const isThisConfirmed = confirmedPlaceIds.has(place.id) || !!schTitle || (confirmedPlace && confirmedPlace.id === place.id);
      const isMyPick = (myVotedPlaceId === place.id);
      const theme = getCategoryTheme(place.category || '기타');

      const item = document.createElement('div');
      item.className = `place-item ${isMyPick ? 'voted-by-me' : ''} ${isThisConfirmed ? 'confirmed-final' : ''}`;
      if (isThisConfirmed) {
        item.style.borderColor = '#F59E0B';
        item.style.backgroundColor = '#FFFBEB';
      }
      item.id = `place-card-${place.id}`;

      item.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('.cat-badge') || e.target.closest('.place-memo-box')) return;
        if (place.lat && place.lng && map) {
          const latNum = parseFloat(place.lat);
          const lngNum = parseFloat(place.lng);
          if (!isNaN(latNum) && !isNaN(lngNum)) {
            if (window.kakao && window.kakao.maps) {
              const pos = new window.kakao.maps.LatLng(latNum, lngNum);
              map.setLevel(3);
              map.panTo(pos);
            } else if (typeof map.setView === 'function') {
              map.setView([latNum, lngNum], 16);
            }
          }
          const m = placeMarkers[place.id];
          if (m && typeof m.openPopup === 'function') m.openPopup();
        }
      });

      // 세부 정보(메모)가 작성되어 있는 경우 리스트 서브라인으로 깔끔하게 표시
      const memoHtml = place.memo ? `
        <div class="place-memo-box" data-place-id="${place.id}" style="margin-top: 6px; font-size: 0.79rem; color: #334155; background: #F8FAFC; padding: 6px 10px; border-radius: 8px; border: 1px solid #E2E8F0; border-left: 3px solid #6366F1; display: flex; align-items: flex-start; gap: 6px; letter-spacing: -0.01em; line-height: 1.4; ${isHost ? 'cursor: pointer;' : ''}" title="${isHost ? '클릭하여 정보 수정' : ''}">
          <span style="flex-shrink: 0; font-size: 0.8rem; margin-top: 1px;">📝</span>
          <span style="flex: 1; word-break: break-word; font-weight: 500;">${escapeHtml(place.memo)}</span>
        </div>
      ` : '';

      item.innerHTML = `
        <div class="place-header" style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
          <div class="place-name" data-place-id="${place.id}" style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; ${isHost ? 'cursor: pointer;' : ''}" title="${isHost ? '클릭하여 장소 정보 수정' : ''}">
            <span style="width: 26px; height: 26px; border-radius: 8px; background: #EEF2FF; border: 1px solid #E0E7FF; display: inline-flex; align-items: center; justify-content: center; font-size: 0.82rem; flex-shrink: 0;">📍</span>
            <span style="font-weight: 800; font-size: 0.96rem; color: #0F172A; letter-spacing: -0.01em;">${escapeHtml(place.place_name)}</span>
            <span class="cat-badge" style="background-color: ${theme.bg}; color: ${theme.text}; border: 1px solid ${theme.border}; font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 12px; display: inline-block;">
              ${escapeHtml(place.category || '기타')}
            </span>
            ${isThisConfirmed ? `<span style="background: #FEF3C7; color: #92400E; font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 10px; border: 1px solid #FDE68A; display: inline-flex; align-items: center; gap: 3px;">👑 확정</span>` : ''}
          </div>
          <div style="display: flex; gap: 6px; flex-shrink: 0; align-items: center;">
            <button type="button" class="btn btn-sm view-map-icon-btn" style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; width: 28px; height: 28px; padding: 0; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 0.82rem; color: #64748B;" title="지도에서 위치 보기">
              🗺️
            </button>
            ${isHost ? `
            <button type="button" class="btn btn-sm btn-danger-outline delete-place-btn" data-place-id="${place.id}" data-place-name="${escapeHtml(place.place_name)}" style="width: 28px; height: 28px; padding: 0; font-size: 0.78rem; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; border: 1px solid #E2E8F0; background: #FFFFFF; color: #94A3B8; transition: all 0.15s ease;" title="후보 장소 삭제">
              🗑️
            </button>
            ` : ''}
          </div>
        </div>
        ${memoHtml}
        ${isThisConfirmed ? `
          <div class="place-actions" style="margin-top: 6px; padding-top: 6px; border-top: 1.5px dashed #FDE68A; display: flex; justify-content: flex-end; align-items: center; gap: 6px;">
            <span style="color: #B45309; font-weight: 600; font-size: 0.76rem; letter-spacing: -0.02em; background: #FEF3C7; padding: 2px 8px; border-radius: 8px; border: 1px solid #FDE68A;">👑 최종 확정 장소${schTitle ? ` (${escapeHtml(schTitle)})` : ''}</span>
          </div>
        ` : ''}
      `;
      return item;
    }

    if (activeCategory === 'ALL') {
      placeList.classList.remove('single-category-view');
      // 1. 등록된 후보 장소에서 전체가 각 유형별로 묶인 형태로 보여줌
      const cats = [...(currentMeeting.categories || [])];
      places.forEach(p => {
        const cat = p.category || '기타';
        if (!cats.includes(cat)) cats.push(cat);
      });
      if (!cats.includes('기타')) cats.push('기타');

      let hasRenderedGroup = false;
      cats.forEach(cat => {
        const catPlaces = places.filter(p => (p.category || '기타') === cat);
        if (catPlaces.length === 0) return;
        hasRenderedGroup = true;

        const theme = getCategoryTheme(cat);
        const groupBlock = document.createElement('div');
        groupBlock.className = 'category-group-block';

        const groupHeader = document.createElement('div');
        groupHeader.className = 'category-group-header';
        groupHeader.style.background = theme.bg;
        groupHeader.style.color = theme.text;
        groupHeader.style.borderLeft = `4px solid ${theme.border}`;
        groupHeader.innerHTML = `
          <span>${escapeHtml(cat)}</span>
          <span class="category-group-count" style="color: ${theme.text};">${catPlaces.length}곳</span>
        `;

        const groupPlacesContainer = document.createElement('div');
        groupPlacesContainer.className = 'category-group-places';

        catPlaces.forEach(p => {
          groupPlacesContainer.appendChild(createPlaceCard(p));
        });

        groupBlock.appendChild(groupHeader);
        groupBlock.appendChild(groupPlacesContainer);
        placeList.appendChild(groupBlock);
      });

      if (!hasRenderedGroup) {
        emptyPlacesState.style.display = 'flex';
        return;
      }
    } else {
      placeList.classList.add('single-category-view');
      places.forEach(place => {
        placeList.appendChild(createPlaceCard(place));
      });
    }

    // 이벤트 리스너 바인딩
    document.querySelectorAll('.host-pick-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleHostPick(btn.dataset.placeId, btn.dataset.placeName);
      });
    });

    document.querySelectorAll('.host-unpick-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleHostUnpick(btn.dataset.placeId, btn.dataset.placeName);
      });
    });

    document.querySelectorAll('.delete-place-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleDeletePlace(btn.dataset.placeId, btn.dataset.placeName);
      });
    });

    document.querySelectorAll('.edit-memo-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openMemoModal(btn.dataset.placeId, btn.dataset.placeName, btn.dataset.memo);
      });
    });

    // [REQ-04] 연필 버튼 제거 및 장소명 / 세부메모 클릭 시 수정 모달 열기
    document.querySelectorAll('.place-name[data-place-id], .place-memo-box[data-place-id]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (!isHost) return;
        e.stopPropagation();
        const pId = el.dataset.placeId;
        const place = (currentMeeting.candidate_places || []).find(p => p.id === pId);
        if (place) {
          openPlaceEditModal(place);
        }
      });
    });
  }

  // --- 후보 장소 전체 정보 수정 모달 (장소명, 유형, 세부메모, URL) ---
  function openPlaceEditModal(place) {
    if (!place || !placeEditModal) return;
    if (editPlaceIdInput) editPlaceIdInput.value = place.id || '';
    if (editPlaceNameInput) editPlaceNameInput.value = place.place_name || '';

    // 카테고리 옵션 채우기
    if (editPlaceCategorySelect && currentMeeting) {
      editPlaceCategorySelect.innerHTML = '';
      const categories = currentMeeting.categories || ['🍽️ 식사', '☕ 카페', '🍻 술자리', '🎉 놀거리', '기타'];
      categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        if ((place.category || '기타') === cat) {
          opt.selected = true;
        }
        editPlaceCategorySelect.appendChild(opt);
      });
      if (place.category && !categories.includes(place.category)) {
        const opt = document.createElement('option');
        opt.value = place.category;
        opt.textContent = place.category;
        opt.selected = true;
        editPlaceCategorySelect.appendChild(opt);
      }
    }

    if (editPlaceMemoInput) editPlaceMemoInput.value = place.memo || '';
    if (editPlaceUrlInput) editPlaceUrlInput.value = place.source_url || '';

    placeEditModal.style.display = 'flex';
    if (editPlaceNameInput) editPlaceNameInput.focus();
  }

  function closePlaceEditModal() {
    if (placeEditModal) placeEditModal.style.display = 'none';
    if (editPlaceIdInput) editPlaceIdInput.value = '';
  }

  if (editPlaceUrlInput) {
    editPlaceUrlInput.addEventListener('paste', (e) => {
      const pastedText = (e.clipboardData || window.clipboardData)?.getData('text') || '';
      if (!pastedText) return;
      const { url, placeName } = extractMapInfo(pastedText);
      if (url) {
        e.preventDefault();
        editPlaceUrlInput.value = url;
        if (placeName && editPlaceNameInput && !editPlaceNameInput.value.trim()) {
          editPlaceNameInput.value = placeName;
        }
      }
    });

    editPlaceUrlInput.addEventListener('input', () => {
      const val = editPlaceUrlInput.value;
      if (val && (val.includes('[네이버') || val.includes('[카카오') || (val.includes('http') && !val.startsWith('http')))) {
        const { url, placeName } = extractMapInfo(val);
        if (url) {
          editPlaceUrlInput.value = url;
          if (placeName && editPlaceNameInput && !editPlaceNameInput.value.trim()) {
            editPlaceNameInput.value = placeName;
          }
        }
      }
    });
  }

  async function handleSavePlaceEdit() {
    const placeId = editPlaceIdInput ? editPlaceIdInput.value : '';
    const placeName = editPlaceNameInput ? editPlaceNameInput.value.trim() : '';
    const category = editPlaceCategorySelect ? editPlaceCategorySelect.value : '';
    const memo = editPlaceMemoInput ? editPlaceMemoInput.value.trim() : '';
    let sourceUrl = editPlaceUrlInput ? editPlaceUrlInput.value.trim() : '';
    if (sourceUrl) {
      const { url } = extractMapInfo(sourceUrl);
      if (url) sourceUrl = url;
    }

    if (!placeId) return;
    if (!placeName) {
      showToast('장소 이름을 입력해 주세요.');
      if (editPlaceNameInput) editPlaceNameInput.focus();
      return;
    }

    if (savePlaceEditBtn) {
      savePlaceEditBtn.disabled = true;
      savePlaceEditBtn.textContent = '저장 중...';
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/places/${placeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': hostToken || ''
        },
        body: JSON.stringify({
          place_name: placeName,
          category: category,
          memo: memo,
          source_url: sourceUrl
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || '후보 장소 정보가 수정되었습니다!');
        closePlaceEditModal();
  loadMeetingData();
      } else {
        showToast(data.message || '후보 장소 수정에 실패했습니다.');
      }
    } catch (err) {
      showToast('후보 장소 수정 중 오류가 발생했습니다.');
    } finally {
      if (savePlaceEditBtn) {
        savePlaceEditBtn.disabled = false;
        savePlaceEditBtn.textContent = '저장하기';
      }
    }
  }

  if (closePlaceEditModalBtn) {
    closePlaceEditModalBtn.addEventListener('click', closePlaceEditModal);
  }
  if (cancelPlaceEditBtn) {
    cancelPlaceEditBtn.addEventListener('click', closePlaceEditModal);
  }
  if (savePlaceEditBtn) {
    savePlaceEditBtn.addEventListener('click', handleSavePlaceEdit);
  }
  if (placeEditModal) {
    placeEditModal.addEventListener('click', (e) => {
      if (e.target === placeEditModal) closePlaceEditModal();
    });
  }

  // --- 주최자: 투표 대상 후보 포함/제외 토글 ---
  async function handleToggleVotingTarget(placeId, currentIsTarget) {
    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/places/${placeId}/voting-target`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': hostToken
        },
        body: JSON.stringify({ is_voting_target: !currentIsTarget })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || '투표 대상 설정이 변경되었습니다.');
  loadMeetingData();
      } else {
        showToast(data.message || '설정 변경에 실패했습니다.');
      }
    } catch (err) {
      showToast('설정 변경 중 오류가 발생했습니다.');
    }
  }

  // --- 세부 정보(메모) 수정 모달 ---
  function openMemoModal(placeId, placeName, currentMemo) {
    editingMemoPlaceId = placeId;
    if (memoModalPlaceName) memoModalPlaceName.textContent = `장소: ${placeName}`;
    if (memoModalTextarea) memoModalTextarea.value = currentMemo || '';
    if (memoModal) memoModal.style.display = 'flex';
    if (memoModalTextarea) memoModalTextarea.focus();
  }

  function closeMemoModal() {
    if (memoModal) memoModal.style.display = 'none';
    editingMemoPlaceId = null;
  }

  if (memoModalCloseBtn) {
    memoModalCloseBtn.addEventListener('click', closeMemoModal);
  }
  if (memoModal) {
    memoModal.addEventListener('click', (e) => {
      if (e.target === memoModal) closeMemoModal();
    });
  }

  if (memoModalSaveBtn) {
    memoModalSaveBtn.addEventListener('click', async () => {
      if (!editingMemoPlaceId) return;
      const memoText = memoModalTextarea ? memoModalTextarea.value.trim() : '';
      memoModalSaveBtn.disabled = true;
      memoModalSaveBtn.textContent = '저장 중...';

      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/places/${editingMemoPlaceId}/memo`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ memo: memoText })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast('장소 세부 정보(메모)가 저장되었습니다!');
          closeMemoModal();
  loadMeetingData();
        } else {
          showToast(data.message || '메모 저장에 실패했습니다.');
        }
      } catch (err) {
        showToast('메모 저장 중 오류가 발생했습니다.');
      } finally {
        memoModalSaveBtn.disabled = false;
        memoModalSaveBtn.textContent = '저장';
      }
    });
  }

  let pollCountdownInterval = null;

  function toLocalDatetimeInputString(date) {
    const pad = n => String(n).padStart(2, '0');
    const y = date.getFullYear();
    const m = pad(date.getMonth() + 1);
    const d = pad(date.getDate());
    const h = pad(date.getHours());
    const min = pad(date.getMinutes());
    return `${y}-${m}-${d}T${h}:${min}`;
  }

  function formatDeadlineDisplay(date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    const dayName = dayNames[date.getDay()];
    const hours = String(date.getHours()).padStart(2, '0');
    const mins = String(date.getMinutes()).padStart(2, '0');
    return `${month}월 ${day}일(${dayName}) ${hours}:${mins} 마감`;
  }

  // --- 하단 전용 투표 섹션 렌더링 ---
  function renderVotingSection(meeting) {
    if (!votingOptionsList) return;

    if (pollCountdownInterval) {
      clearInterval(pollCountdownInterval);
      pollCountdownInterval = null;
    }

    const isHost = isHostModeActive();
    const polls = (meeting.polls && Array.isArray(meeting.polls)) ? meeting.polls : (meeting.poll ? [meeting.poll] : []);

    const noPollCard = document.getElementById('noPollCard');
    const noPollHostAction = document.getElementById('noPollHostAction');
    const noPollGuestNotice = document.getElementById('noPollGuestNotice');

    if (polls.length === 0) {
      if (votingCard) votingCard.style.display = 'none';
      if (multiPollTabsWrap) multiPollTabsWrap.style.display = 'none';
      if (noPollCard) {
        noPollCard.style.display = 'block';
        if (noPollHostAction) noPollHostAction.style.display = isHost ? 'block' : 'none';
        if (noPollGuestNotice) noPollGuestNotice.style.display = isHost ? 'none' : 'block';
      }
      return;
    } else {
      if (noPollCard) noPollCard.style.display = 'none';
      if (votingCard) votingCard.style.display = 'block';
    }

    // 현재 선택된 activePollId 유효성 체크 및 기본값 설정
    if (!activePollId || !polls.some(p => p.id === activePollId)) {
      activePollId = polls[0].id;
    }

    const activePoll = polls.find(p => p.id === activePollId) || polls[0];

    // 사용자가 'add' 탭에 있지 않다면 투표의 기본 selection_type과 동기화
    if (currentPollMode !== 'add') {
      currentPollMode = activePoll.selection_type || 'single';
    }

    // 1 & 3. 다중 투표 탭 바 렌더링 (여러 개의 투표를 한번에 진행)
    renderMultiPollTabs(polls, activePoll, meeting);

    // 마감 계산
    let deadlineDate = null;
    let isAutoExpired = false;
    if (activePoll.deadline) {
      const parsed = new Date(activePoll.deadline);
      if (!isNaN(parsed.getTime())) {
        deadlineDate = parsed;
        if (Date.now() >= deadlineDate.getTime()) {
          isAutoExpired = true;
        }
      }
    }

    const isConfirmed = (meeting.status === 'confirmed');
    const isClosed = !!(activePoll.is_closed || isAutoExpired || activePoll.auto_closed);
    const allPlaces = meeting.candidate_places || [];

    // 마감 타이머 박스 처리
    if (deadlineDate) {
      if (pollDeadlineContainer) pollDeadlineContainer.style.display = 'flex';
      if (pollDeadlineTimeText) pollDeadlineTimeText.textContent = formatDeadlineDisplay(deadlineDate);

      const updateCountdownUI = () => {
        const remainingMs = deadlineDate.getTime() - Date.now();
        if (remainingMs <= 0) {
          if (pollCountdownBadge) {
            pollCountdownBadge.textContent = '⏰ 자동 마감됨';
            pollCountdownBadge.className = 'countdown-badge expired';
          }
          if (pollCountdownInterval) {
            clearInterval(pollCountdownInterval);
            pollCountdownInterval = null;
          }
          if (!isClosed) {
  loadMeetingData();
          }
          return;
        }

        const totalSeconds = Math.floor(remainingMs / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;

        let badgeText = '';
        if (hours >= 24) {
          const days = Math.floor(hours / 24);
          const remHours = hours % 24;
          badgeText = `남은 시간 ${days}일 ${remHours}시간`;
        } else {
          badgeText = `남은 시간 ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }

        if (pollCountdownBadge) {
          pollCountdownBadge.textContent = badgeText;
          if (hours === 0 && mins < 30) {
            pollCountdownBadge.className = 'countdown-badge urgent';
          } else {
            pollCountdownBadge.className = 'countdown-badge';
          }
        }
      };

      updateCountdownUI();
      if (!isClosed && !isAutoExpired) {
        pollCountdownInterval = setInterval(updateCountdownUI, 1000);
      }
    } else {
      if (pollDeadlineContainer) pollDeadlineContainer.style.display = 'none';
    }

    // 투표 제목 & 설명 커스텀 반영
    if (votingCardTitle) {
      votingCardTitle.textContent = activePoll.title || '어디로 갈까요? 후보 장소 투표';
    }
    if (votingGuideText) {
      if (isClosed) {
        votingGuideText.textContent = (isAutoExpired || activePoll.auto_closed)
          ? '⏰ 마감 시간이 지나 투표가 자동으로 마감되었습니다.'
          : '🔒 모임장에 의해 투표가 마감되었습니다.';
      } else if (activePoll.description) {
        votingGuideText.textContent = activePoll.description;
      } else {
        votingGuideText.textContent = (currentPollMode === 'multiple')
          ? '마음에 드는 후보를 여러 개 선택하여 투표해 주세요.'
          : '가장 마음에 드는 후보 1곳을 선택하여 투표해 주세요.';
      }
    }

    // 상태 배지 업데이트
    if (votingStatusBadge) {
      if (isClosed) {
        votingStatusBadge.textContent = '🔒 투표 마감';
        votingStatusBadge.style.background = '#FEF2F2';
        votingStatusBadge.style.color = '#DC2626';
      } else {
        const modeLabel = (activePoll.selection_type === 'multiple') ? '중복선택 가능' : '단일선택';
        votingStatusBadge.textContent = `진행 중 (${modeLabel})`;
        votingStatusBadge.style.background = '#EEF2FF';
        votingStatusBadge.style.color = '#4F46E5';
      }
    }

    // 2. 자신이 투표 완료한 거는 초록색, 아직 안한거는 빨간색으로 상단에 표시
    const myVotes = activePoll.my_votes || [];
    const hasVoted = myVotes.length > 0;
    if (myVoteStatusBadge) {
      if (hasVoted) {
        myVoteStatusBadge.textContent = '✓ 투표 완료';
        myVoteStatusBadge.style.background = '#DEF7EC';
        myVoteStatusBadge.style.color = '#03543F';
        myVoteStatusBadge.style.border = '1px solid #84E1BC';
      } else {
        myVoteStatusBadge.textContent = '✕ 미투표';
        myVoteStatusBadge.style.background = '#FDE8E8';
        myVoteStatusBadge.style.color = '#9B1C1C';
        myVoteStatusBadge.style.border = '1px solid #F8B4B4';
      }
      myVoteStatusBadge.style.display = 'inline-block';
    }

    // 참여자 수 배지
    if (voterCountBadge) {
      const vCount = activePoll.total_voters || 0;
      voterCountBadge.textContent = `${vCount}명 참여`;
    }

    // 투표 컨트롤 툴바 (설정/수정, 마감, 삭제 - 마감/확정 상태에서도 삭제 및 관리 가능)
    if (manageVoteGroupBtn) {
      manageVoteGroupBtn.style.display = isHost ? 'inline-flex' : 'none';
    }
    if (hostPollControls) {
      hostPollControls.style.display = isHost ? 'flex' : 'none';
      if (quickTogglePollStatusBtn) {
        quickTogglePollStatusBtn.textContent = isClosed ? '🔓 투표 다시 열기' : '🔒 투표 마감';
        quickTogglePollStatusBtn.style.color = isClosed ? '#059669' : '#475569';
      }
      if (deleteCurrentPollBtn) {
        deleteCurrentPollBtn.style.display = 'inline-block';
      }
    }

    // 마감 안내 배너
    if (votingClosedBanner) {
      votingClosedBanner.style.display = isClosed ? 'block' : 'none';
      if (votingClosedReasonText) {
        if (isAutoExpired || activePoll.auto_closed) {
          votingClosedReasonText.textContent = '⏰ 설정된 마감 시간이 지나 투표가 자동으로 마감되었습니다. 투표 참여 및 변경이 제한됩니다.';
        } else {
          votingClosedReasonText.textContent = '🔒 주최자에 의해 투표가 마감되었습니다. 투표 참여 및 변경이 제한됩니다.';
        }
      }
    }

    // 4. 모드 탭 UI 갱신 (하나만 선택, 중복선택, 추가)
    updatePollModeUI();

    // 4-추가 패널: 후보 장소 드롭다운 & 카테고리 일괄 추가 칩 설정
    renderPollAddOptionPanel(activePoll, allPlaces, isClosed);

    // 2. 카테고리 일괄 선택 영역 (중복선택 모드일 때)
    renderCategoryBatchSelectWrap(activePoll, allPlaces, isClosed);

    // 투표 대상 후보 장소들 추출
    let votingTargetPlaces = allPlaces;
    if (activePoll.candidate_ids && Array.isArray(activePoll.candidate_ids)) {
      votingTargetPlaces = allPlaces.filter(p => activePoll.candidate_ids.includes(p.id));
    }
    const customOptions = activePoll.custom_options || [];

    // 투표 후보 선택 상태 동기화 (새 투표방 선택 또는 서버 데이터 갱신 시)
    const currentMyVotesJson = JSON.stringify((myVotes || []).slice().sort());
    if (lastLoadedPollId !== activePoll.id || lastLoadedMyVotesJson !== currentMyVotesJson) {
      selectedVotePlaceIds = new Set(myVotes);
      lastLoadedPollId = activePoll.id;
      lastLoadedMyVotesJson = currentMyVotesJson;
    }

    // 투표 카테고리 필터 탭 (votingCategoryTabs)
    renderVotingCategoryTabs(votingTargetPlaces, customOptions);

    // 후보 목록 렌더링
    renderVotingOptionsList(activePoll, votingTargetPlaces, customOptions, isClosed, isHost, isConfirmed);

    // [REQ-5] 투표 마감 시 결과 팝업 자동 표출 (세션 당 1회)
    if (isClosed && activePoll) {
      const autoPopupKey = `allmeet_poll_res_popup_${MEETING_ID}_${activePoll.id}`;
      if (!sessionStorage.getItem(autoPopupKey)) {
        sessionStorage.setItem(autoPopupKey, '1');
        setTimeout(() => {
          showPollResultModal(activePoll);
        }, 500);
      }
    }
  }

  // --- 다중 투표 네비게이션 탭 바 렌더링 ---
  function renderMultiPollTabs(polls, activePoll, meeting) {
    if (!multiPollTabs) return;
    multiPollTabs.innerHTML = '';
    const isHost = isHostModeActive();

    if (!polls || polls.length === 0) {
      if (multiPollTabsWrap) multiPollTabsWrap.style.display = 'none';
      return;
    }

    // [사용자 요청] 참여자(게스트)도 투표가 1개 이상이면 상태(빨강/초록)를 확인할 수 있도록 탭 바 표시
    // 주최자는 새 투표 추가 버튼(+ 새 투표 추가)을 추가로 이용 가능
    // (투표가 0개일 때만 숨김)

    if (multiPollTabsWrap) {
      multiPollTabsWrap.style.display = 'flex';
    }
    if (addNewPollBtn) {
      addNewPollBtn.style.display = isHost ? 'inline-block' : 'none';
    }

    polls.forEach((p, idx) => {
      const isActive = (p.id === activePoll.id);
      const myVotes = p.my_votes || [];
      const hasVoted = myVotes.length > 0;

      const tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.className = `btn btn-sm`;

      // [사용자 요청] 미투표=전체 빨강, 투표 완료=전체 초록, 내부 글자(투표/미투표) 배지 제거
      let tabBg, tabColor, tabBorder, tabShadow;
      if (hasVoted) {
        tabBg = isActive ? '#10B981' : '#ECFDF5';
        tabColor = isActive ? '#FFFFFF' : '#047857';
        tabBorder = isActive ? '#059669' : '#A7F3D0';
        tabShadow = isActive ? '0 2px 8px rgba(16, 185, 129, 0.4)' : 'none';
      } else {
        tabBg = isActive ? '#EF4444' : '#FEF2F2';
        tabColor = isActive ? '#FFFFFF' : '#B91C1C';
        tabBorder = isActive ? '#DC2626' : '#FECACA';
        tabShadow = isActive ? '0 2px 8px rgba(239, 68, 68, 0.4)' : 'none';
      }

      tabBtn.style.cssText = `
        font-size: 0.82rem;
        font-weight: ${isActive ? '800' : '700'};
        white-space: nowrap;
        border-radius: 20px;
        padding: 6px 14px;
        transition: all 0.2s;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: ${tabBg};
        color: ${tabColor};
        border: 1.5px solid ${tabBorder};
        box-shadow: ${tabShadow};
      `;

      let icon = (p.selection_type === 'multiple') ? '☑️' : '🗳️';
      let titleDisplay = p.title || `투표 ${idx + 1}`;
      if (titleDisplay.length > 14) {
        titleDisplay = titleDisplay.slice(0, 14) + '...';
      }

      tabBtn.innerHTML = `
        <span>${icon} ${escapeHtml(titleDisplay)}</span>
        ${p.is_closed ? '<span style="font-size: 0.7rem; opacity: 0.85;">🔒</span>' : ''}
      `;

      if (isHost && polls.length > 1) {
        const delBtn = document.createElement('span');
        delBtn.innerHTML = '&times;';
        delBtn.title = '이 투표 삭제';
        delBtn.style.cssText = 'margin-left: 5px; font-size: 0.95rem; line-height: 1; padding: 0 3px; border-radius: 50%; opacity: 0.75; cursor: pointer; transition: opacity 0.15s;';
        delBtn.addEventListener('mouseenter', () => delBtn.style.opacity = '1');
        delBtn.addEventListener('mouseleave', () => delBtn.style.opacity = '0.75');
        delBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (!confirm(`'${p.title || "투표"}'를 정말 삭제하시겠습니까?\n투표 내역과 결과가 모두 삭제됩니다.`)) return;
          try {
            const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${p.id}`, {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json', 'X-Host-Token': hostToken || '' }
            });
            const data = await res.json();
            if (res.ok && data.success) {
              showToast('투표가 삭제되었습니다.');
              activePollId = null;
  loadMeetingData();
            } else {
              showToast(data.message || '투표 삭제에 실패했습니다.');
            }
          } catch(err) {
            showToast('투표 삭제 중 오류가 발생했습니다.');
          }
        });
        tabBtn.appendChild(delBtn);
      }

      tabBtn.addEventListener('click', () => {
        activePollId = p.id;
        currentPollMode = p.selection_type || 'single';
        renderVotingSection(currentMeeting);
        if (currentMeeting && currentMeeting.candidate_places) {
          updateMapMarkers(currentMeeting.candidate_places, currentMeeting.confirmed_place, activeCategory);
        }
      });

      multiPollTabs.appendChild(tabBtn);

      if (isActive) {
        requestAnimationFrame(() => {
          try {
            tabBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
          } catch (e) {}
        });
      }
    });
  }

  // --- 4. 모드 탭 UI 동기화 (하나만 선택 / 중복선택 / 추가) ---
  function updatePollModeUI() {
    const tabs = [
      { el: tabModeSingle, mode: 'single' },
      { el: tabModeMultiple, mode: 'multiple' },
      { el: tabModeAdd, mode: 'add' }
    ];

    tabs.forEach(({ el, mode }) => {
      if (!el) return;
      if (currentPollMode === mode) {
        el.className = 'poll-mode-tab active';
        el.style.background = 'white';
        el.style.color = '#1E293B';
        el.style.fontWeight = '700';
        el.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
      } else {
        el.className = 'poll-mode-tab';
        el.style.background = 'transparent';
        el.style.color = '#64748B';
        el.style.fontWeight = '600';
        el.style.boxShadow = 'none';
      }
    });

    if (pollAddOptionPanel) {
      pollAddOptionPanel.style.display = (currentPollMode === 'add') ? 'block' : 'none';
    }
    if (categoryBatchSelectWrap) {
      categoryBatchSelectWrap.style.display = 'none';
    }
  }

  // --- 4-추가 패널: 등록된 장소 선택 & 카테고리 일괄 추가 칩 ---
  function renderPollAddOptionPanel(activePoll, allPlaces, isClosed) {
    if (!pollAddOptionPanel) return;

    const includedIds = activePoll.candidate_ids || [];
    const unincludedPlaces = allPlaces.filter(p => !includedIds.includes(p.id));

    // 카테고리 일괄 추가 칩
    if (quickAddCategoryBatchChips) {
      quickAddCategoryBatchChips.innerHTML = '';
      if (unincludedPlaces.length > 0) {
        const catMap = {};
        unincludedPlaces.forEach(p => {
          const c = p.category || '기타';
          catMap[c] = (catMap[c] || 0) + 1;
        });

        Object.entries(catMap).forEach(([cat, count]) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'btn btn-outline btn-xs';
          chip.style.cssText = 'font-size: 0.74rem; padding: 4px 10px; border-radius: 14px; background: white; border-color: #6366F1; color: #4F46E5; font-weight: 600; cursor: pointer; white-space: nowrap; flex-shrink: 0;';
          chip.textContent = `+ ${cat} 전체 (${count}곳)`;
          chip.addEventListener('click', async () => {
            if (isClosed) {
              showToast('마감된 투표에는 선택지를 추가할 수 없습니다.');
              return;
            }
            const placesToAdd = unincludedPlaces.filter(p => (p.category || '기타') === cat);
            try {
              for (const p of placesToAdd) {
                await fetch(`/api/meetings/${MEETING_ID}/polls/${activePoll.id}/options`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ type: 'place', place_id: p.id })
                });
              }
              showToast(`[${cat}] 카테고리 ${placesToAdd.length}곳이 투표 후보에 추가되었습니다!`);
              await loadMeetingData();
              currentPollMode = activePoll.selection_type || 'single';
              renderVotingSection(currentMeeting);
            } catch (e) {
              showToast('장소 추가 중 오류가 발생했습니다.');
            }
          });
          quickAddCategoryBatchChips.appendChild(chip);
        });
      }
    }

    // 드롭다운
    if (quickAddPlaceSelect) {
      quickAddPlaceSelect.innerHTML = '';
      if (unincludedPlaces.length === 0) {
        quickAddPlaceSelect.innerHTML = '<option value="">모든 후보 장소가 이미 투표에 포함되어 있습니다</option>';
        if (quickAddPlaceBtn) quickAddPlaceBtn.disabled = true;
      } else {
        quickAddPlaceSelect.innerHTML = '<option value="">추가할 장소를 선택해 주세요</option>' + 
          unincludedPlaces.map(p => `<option value="${p.id}">${escapeHtml(p.place_name)} (${escapeHtml(p.category || '기타')})</option>`).join('');
        if (quickAddPlaceBtn) quickAddPlaceBtn.disabled = false;
      }
    }
  }

  // --- 2. 카테고리 일괄 선택 영역 (사용자 요청으로 제거됨) ---
  function renderCategoryBatchSelectWrap(activePoll, allPlaces, isClosed) {
    if (categoryBatchSelectWrap) {
      categoryBatchSelectWrap.style.display = 'none';
    }
  }

  // --- 유형별 투표 탭 바 ---
  function renderVotingCategoryTabs(votingTargetPlaces, customOptions) {
    if (!votingCategoryTabs) return;
    votingCategoryTabs.innerHTML = '';

    const catCounts = {};
    votingTargetPlaces.forEach(p => {
      const cat = p.category || '기타';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    });
    if (customOptions.length > 0) {
      catCounts['✏️ 직접 추가 항목'] = customOptions.length;
    }

    const totalCount = votingTargetPlaces.length + customOptions.length;
    if (totalCount === 0) {
      votingCategoryTabs.style.display = 'none';
      return;
    }

    const availableCats = ['ALL', ...Object.keys(catCounts)];
    if (activeVotingCategory !== 'ALL' && !catCounts[activeVotingCategory]) {
      activeVotingCategory = 'ALL';
    }

    availableCats.forEach(cat => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = (activeVotingCategory === cat);
      btn.className = `category-tab ${isSelected ? 'active' : ''}`;
      btn.style.cssText = isSelected 
        ? 'background: var(--primary); color: white; border: 1px solid var(--primary); padding: 5px 12px; border-radius: 20px; font-size: 0.82rem; font-weight: 600; cursor: pointer; white-space: nowrap;'
        : 'background: #F1F5F9; color: var(--text-muted); border: 1px solid #CBD5E1; padding: 5px 12px; border-radius: 20px; font-size: 0.82rem; font-weight: 500; cursor: pointer; white-space: nowrap;';

      if (cat === 'ALL') {
        btn.textContent = `전체 (${totalCount})`;
      } else {
        btn.textContent = `${cat} (${catCounts[cat]})`;
      }

      btn.addEventListener('click', () => {
        activeVotingCategory = cat;
        if (cat !== 'ALL' && cat !== '✏️ 직접 추가 항목') {
          activeCategory = cat;
          if (mapCategoryFilter) mapCategoryFilter.value = cat;
          updateActiveTab();
          renderFilteredPlaces();
          if (currentMeeting) {
            updateMapMarkers(currentMeeting.candidate_places, currentMeeting.confirmed_place, activeCategory);
          }
        } else if (cat === 'ALL') {
          activeCategory = 'ALL';
          if (mapCategoryFilter) mapCategoryFilter.value = 'ALL';
          updateActiveTab();
          renderFilteredPlaces();
          if (currentMeeting) {
            updateMapMarkers(currentMeeting.candidate_places, currentMeeting.confirmed_place, 'ALL');
          }
        }
        renderVotingSection(currentMeeting);
      });

      votingCategoryTabs.appendChild(btn);
    });
    votingCategoryTabs.style.display = 'flex';
  }

  // --- 투표 후보 체크 토글 헬퍼 ---
  function toggleVoteSelection(id, mode) {
    if (mode === 'single') {
      if (selectedVotePlaceIds.has(id)) {
        selectedVotePlaceIds.delete(id);
      } else {
        selectedVotePlaceIds.clear();
        selectedVotePlaceIds.add(id);
      }
    } else {
      // multiple
      if (selectedVotePlaceIds.has(id)) {
        selectedVotePlaceIds.delete(id);
      } else {
        selectedVotePlaceIds.add(id);
      }
    }
  }

  // --- 투표 항목 목록 렌더링 ---
  function renderVotingOptionsList(activePoll, votingTargetPlaces, customOptions, isClosed, isHost, isConfirmed) {
    if (!votingOptionsList) return;
    votingOptionsList.innerHTML = '';

    const myVotes = activePoll.my_votes || [];
    const voteCounts = activePoll.vote_counts || {};
    const voterNamesMap = activePoll.voter_names_by_option || {};
    const confirmedPlaceIds = getConfirmedPlaceIds(currentMeeting);

    const totalItems = votingTargetPlaces.length + customOptions.length;
    if (totalItems === 0) {
      const msg = isHost
        ? '현재 투표에 포함된 후보 항목이 없습니다.<br>위 <strong>[🎯 투표 수정]</strong> 또는 <strong>[➕ 추가]</strong> 탭을 눌러 후보 항목을 추가해 주세요!'
        : '모임장이 투표 후보 항목을 준비 중입니다.<br>잠시 후 다시 확인해 주세요!';
      votingOptionsList.innerHTML = `
        <div style="text-align: center; padding: 24px 16px; color: var(--text-muted); font-size: 0.88rem; background: #FFFFFF; border-radius: var(--radius); border: 1px dashed var(--border); line-height: 1.5;">
          ${msg}
        </div>
      `;
      updateSubmitVoteButtonSummary(myVotes, isClosed);
      return;
    }

    // 장소 후보들 필터링
    let displayedPlaces = votingTargetPlaces;
    if (activeVotingCategory !== 'ALL') {
      displayedPlaces = votingTargetPlaces.filter(p => (p.category || '기타') === activeVotingCategory);
    }

    // 1. 장소 후보 항목들
    if (activeVotingCategory === 'ALL' || activeVotingCategory !== '✏️ 직접 추가 항목') {
      displayedPlaces.forEach((place, idx) => {
        const isChecked = selectedVotePlaceIds.has(place.id);
        const isMyVoted = myVotes.includes(place.id);
        const theme = getCategoryTheme(place.category || '기타');

        const optItem = document.createElement('div');
        optItem.className = `voting-option-item ${isChecked ? 'selected' : ''} ${isClosed ? 'disabled' : ''}`;
        optItem.dataset.id = place.id;
        optItem.style.cursor = isClosed ? 'default' : 'pointer';

        const isThisConfirmed = confirmedPlaceIds.has(place.id) || Boolean(place.is_confirmed);

        optItem.innerHTML = `
          <div class="voting-option-left" style="flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0;">
            <div class="vote-candidate-badge" style="width: 28px; height: 28px; border-radius: 8px; background: ${isChecked ? '#4F46E5' : '#F1F5F9'}; color: ${isChecked ? '#FFFFFF' : '#475569'}; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.82rem; flex-shrink: 0; box-shadow: ${isChecked ? '0 2px 6px rgba(79, 70, 229, 0.3)' : 'none'}; border: 1px solid ${isChecked ? '#4338CA' : '#E2E8F0'};" title="${idx + 1}번">
              ${idx + 1}
            </div>
            <div style="flex: 1; min-width: 0;">
              <div class="voting-option-name" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <span style="font-weight: 700; color: #1E293B; font-size: 0.95rem;">${escapeHtml(place.place_name)}</span>
                <span class="cat-badge" style="background-color: ${theme.bg}; color: ${theme.text}; border: 1px solid ${theme.border}; font-size: 0.72rem; padding: 1px 6px;">
                  ${escapeHtml(place.category || '기타')}
                </span>
              </div>
              ${place.memo ? `
              <div class="voting-option-meta" style="color: #64748B; margin-top: 3px; font-size: 0.78rem;">
                <span>📝 ${escapeHtml(place.memo)}</span>
              </div>
              ` : ''}
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
            ${!isClosed ? `
              <div class="vote-check-circle" style="width: 32px; height: 32px; border-radius: 50%; border: 2px solid ${isChecked ? '#4F46E5' : '#CBD5E1'}; background: ${isChecked ? 'linear-gradient(135deg, #6366F1, #4F46E5)' : '#FFFFFF'}; color: ${isChecked ? '#FFFFFF' : 'transparent'}; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 1rem; transition: all 0.18s ease; cursor: pointer; box-shadow: ${isChecked ? '0 2px 8px rgba(79, 70, 229, 0.35)' : 'none'};" title="${isChecked ? '선택 취소' : '투표 선택'}">
                ✓
              </div>
            ` : (isMyVoted ? '<div style="width: 32px; height: 32px; border-radius: 50%; border: 2px solid #059669; background: #ECFDF5; color: #059669; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 1rem;" title="내 투표">✓</div>' : '<div style="width: 32px; height: 32px; border-radius: 50%; border: 1px dashed #CBD5E1; color: #CBD5E1; display: flex; align-items: center; justify-content: center; font-size: 0.8rem;">-</div>')}
          </div>
        `;

        if (!isClosed) {
          optItem.addEventListener('click', (e) => {
            e.preventDefault();
            toggleVoteSelection(place.id, currentPollMode);
            renderVotingOptionsList(activePoll, votingTargetPlaces, customOptions, isClosed, isHost, isConfirmed);
          });
        }

        votingOptionsList.appendChild(optItem);
      });
    }

    // 2. 직접 추가된 커스텀 텍스트 항목들
    if (activeVotingCategory === 'ALL' || activeVotingCategory === '✏️ 직접 추가 항목') {
      const baseOffset = (activeVotingCategory === 'ALL') ? displayedPlaces.length : 0;
      customOptions.forEach((opt, optIdx) => {
        const isChecked = selectedVotePlaceIds.has(opt.id);
        const isMyVoted = myVotes.includes(opt.id);
        const candidateNum = baseOffset + optIdx + 1;

        const optItem = document.createElement('div');
        optItem.className = `voting-option-item ${isChecked ? 'selected' : ''} ${isClosed ? 'disabled' : ''}`;
        optItem.dataset.id = opt.id;
        optItem.style.cursor = isClosed ? 'default' : 'pointer';

        optItem.innerHTML = `
          <div class="voting-option-left" style="flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0;">
            <div class="vote-candidate-badge" style="width: 28px; height: 28px; border-radius: 8px; background: ${isChecked ? '#4F46E5' : '#F1F5F9'}; color: ${isChecked ? '#FFFFFF' : '#475569'}; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.82rem; flex-shrink: 0; box-shadow: ${isChecked ? '0 2px 6px rgba(79, 70, 229, 0.3)' : 'none'}; border: 1px solid ${isChecked ? '#4338CA' : '#E2E8F0'};" title="${candidateNum}번">
              ${candidateNum}
            </div>
            <div style="flex: 1; min-width: 0;">
              <div class="voting-option-name" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <span style="font-weight: 700; color: #1E293B; font-size: 0.95rem;">✏️ ${escapeHtml(opt.text)}</span>
                <span class="cat-badge" style="background-color: #F1F5F9; color: #475569; border: 1px solid #CBD5E1; font-size: 0.72rem; padding: 1px 6px;">
                  직접 추가 선택지
                </span>
              </div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
            ${!isClosed ? `
              <div class="vote-check-circle" style="width: 32px; height: 32px; border-radius: 50%; border: 2px solid ${isChecked ? '#4F46E5' : '#CBD5E1'}; background: ${isChecked ? 'linear-gradient(135deg, #6366F1, #4F46E5)' : '#FFFFFF'}; color: ${isChecked ? '#FFFFFF' : 'transparent'}; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 1rem; transition: all 0.18s ease; cursor: pointer; box-shadow: ${isChecked ? '0 2px 8px rgba(79, 70, 229, 0.35)' : 'none'};" title="${isChecked ? '선택 취소' : '투표 선택'}">
                ✓
              </div>
            ` : (isMyVoted ? '<div style="width: 32px; height: 32px; border-radius: 50%; border: 2px solid #059669; background: #ECFDF5; color: #059669; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 1rem;" title="내 투표">✓</div>' : '<div style="width: 32px; height: 32px; border-radius: 50%; border: 1px dashed #CBD5E1; color: #CBD5E1; display: flex; align-items: center; justify-content: center; font-size: 0.8rem;">-</div>')}
          </div>
        `;

        if (!isClosed) {
          optItem.addEventListener('click', (e) => {
            e.preventDefault();
            toggleVoteSelection(opt.id, currentPollMode);
            renderVotingOptionsList(activePoll, votingTargetPlaces, customOptions, isClosed, isHost, isConfirmed);
          });
        }

        votingOptionsList.appendChild(optItem);
      });
    }

    updateSubmitVoteButtonSummary(myVotes, isClosed);
  }

  // --- 하단 투표 상태 요약 및 제출 버튼 ---
  function updateSubmitVoteButtonSummary(myVotes, isClosed) {
    if (!submitVoteBtn) return;

    if (isClosed) {
      submitVoteBtn.disabled = true;
      submitVoteBtn.className = 'btn btn-outline';
      submitVoteBtn.style.cssText = 'width: 100%; padding: 8px 12px; font-weight: 600; font-size: 0.84rem; border-radius: 8px; text-align: center;';
      submitVoteBtn.innerHTML = '<span>🔒 투표가 마감되었습니다</span>';
      return;
    }

    const selectedCount = selectedVotePlaceIds.size;
    const myVoteSet = new Set(myVotes || []);

    // 서버에 저장된 투표와 현재 체크된 상태 비교
    let isChanged = (selectedCount !== myVoteSet.size);
    if (!isChanged) {
      for (const id of selectedVotePlaceIds) {
        if (!myVoteSet.has(id)) {
          isChanged = true;
          break;
        }
      }
    }

    if (selectedCount === 0) {
      if (myVoteSet.size > 0) {
        // 기존 투표가 있었으나 모든 선택을 해제한 상태 -> 취소 제출 가능
        submitVoteBtn.disabled = false;
        submitVoteBtn.className = 'btn btn-outline';
        submitVoteBtn.style.cssText = 'width: 100%; padding: 8px 12px; font-weight: 600; font-size: 0.84rem; border-radius: 8px; color: #DC2626; border: 1.5px solid #F87171; background: #FEF2F2; text-align: center; cursor: pointer;';
        submitVoteBtn.innerHTML = `
          <span style="font-size: 0.84rem; display: flex; align-items: center; justify-content: center; gap: 5px;">
            <span>🗑️</span>
            <span>선택 항목 없음 (제출 시 내 투표 취소)</span>
          </span>
        `;
      } else {
        // 아직 투표 안 했고 선택도 안 한 상태
        submitVoteBtn.disabled = true;
        submitVoteBtn.className = 'btn btn-outline';
        submitVoteBtn.style.cssText = 'width: 100%; padding: 8px 12px; font-weight: 500; font-size: 0.82rem; border-radius: 8px; color: #64748B; border: 1px dashed #CBD5E1; background: #F8FAFC; text-align: center; cursor: default;';
        submitVoteBtn.innerHTML = '<span>💡 원하는 장소를 선택한 뒤 [투표 제출하기]를 눌러주세요</span>';
      }
    } else {
      submitVoteBtn.disabled = false;
      if (isChanged) {
        // 새로운 선택 또는 변경 사항이 있는 경우 -> 제출 유도 (파란/남색 강조)
        submitVoteBtn.className = 'btn btn-primary';
        submitVoteBtn.style.cssText = 'width: 100%; padding: 8px 12px; font-weight: 700; border-radius: 8px; background: linear-gradient(135deg, #4F46E5, #4338CA); color: #FFFFFF; border: none; box-shadow: 0 2px 8px rgba(79, 70, 229, 0.3); text-align: center; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;';
        submitVoteBtn.innerHTML = `
          <span style="font-size: 0.88rem; font-weight: 700; display: flex; align-items: center; gap: 5px;">
            <span>🗳️</span>
            <span>선택한 ${selectedCount}곳 투표 제출하기</span>
          </span>
          <span style="font-size: 0.72rem; font-weight: 400; opacity: 0.92;">버튼을 누르면 투표가 반영됩니다</span>
        `;
      } else {
        // 이미 제출된 투표와 동일한 경우 -> 투표 완료 상태
        submitVoteBtn.className = 'btn btn-success';
        submitVoteBtn.style.cssText = 'width: 100%; padding: 7px 12px; font-weight: 600; border-radius: 8px; background: linear-gradient(135deg, #10B981, #059669); color: #FFFFFF; border: none; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.2); text-align: center; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;';
        submitVoteBtn.innerHTML = `
          <span style="font-size: 0.86rem; font-weight: 600; display: flex; align-items: center; gap: 5px;">
            <span>✅</span>
            <span>투표 완료 (${selectedCount}곳 선택됨)</span>
          </span>
          <span style="font-size: 0.70rem; font-weight: 400; opacity: 0.92;">카드를 다시 누르면 투표를 변경하거나 취소할 수 있습니다</span>
        `;
      }
    }
  }

  // --- 2. 카테고리 일괄 투표 처리 ---
  async function handleBatchCategoryVote(categoryName, action) {
    if (!currentMeeting || !activePollId) return;
    const polls = currentMeeting.polls || [];
    const poll = polls.find(p => p.id === activePollId) || currentMeeting.poll;
    if (!poll || poll.is_closed) {
      showToast('투표가 마감되어 참여할 수 없습니다.');
      return;
    }

    const allPlaces = currentMeeting.candidate_places || [];
    const pollPlaceIds = poll.candidate_ids || allPlaces.map(p => p.id);
    const catPlaces = allPlaces.filter(p => pollPlaceIds.includes(p.id) && (p.category || '기타') === categoryName);
    if (catPlaces.length === 0) return;

    let voterName = (localStorage.getItem('voter_name') || '').trim();
    if (!voterName) {
      showToast('투표 참여를 위해 참여자 닉네임을 먼저 입력해 주세요.');
      openGuestNicknameModal((savedNick) => {
        if (savedNick) {
          handleCategoryVote(categoryName, action);
        }
      });
      return;
    }

    const myVotes = poll.my_votes || [];
    const targetPlaces = action === 'unvote'
      ? catPlaces.filter(p => myVotes.includes(p.id))
      : catPlaces.filter(p => !myVotes.includes(p.id));

    if (targetPlaces.length === 0) return;

    try {
      for (const p of targetPlaces) {
        await fetch(`/api/meetings/${MEETING_ID}/polls/${activePollId}/vote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            place_id: p.id,
            target_id: p.id,
            participant_id: participantId,
            participant_name: voterName || '참여자',
            mode: 'multiple'
          })
        });
      }
      showToast(action === 'unvote' ? `[${categoryName}] 전체 투표가 취소되었습니다.` : `[${categoryName}] 모든 장소에 투표했습니다!`);
      await loadMeetingData();
    } catch (err) {
      showToast('일괄 투표 처리 중 오류가 발생했습니다.');
    }
  }

  // --- 1. 주최자 투표 내용 직접 처음부터 만들기 & 설정 모달 로직 ---
  function openPollConfigModal(isNew = false) {
    if (!currentMeeting || !pollConfigModal) return;
    const polls = currentMeeting.polls || [];
    const poll = isNew ? {} : (polls.find(p => p.id === activePollId) || currentMeeting.poll || polls[0] || {});
    if (!isNew && poll.id && !activePollId) {
      activePollId = poll.id;
    }
    const places = currentMeeting.candidate_places || [];

    if (pollModalHeading) {
      pollModalHeading.textContent = isNew ? '➕ 새 투표 만들기' : '🎯 투표 수정';
    }
    const pollModalGuideText = document.getElementById('pollModalGuideText');
    if (pollModalGuideText) {
      pollModalGuideText.textContent = isNew 
        ? '💡 새로운 투표의 질문과 참여 후보를 직접 지정하여 추가할 수 있습니다.' 
        : '💡 원하는 질문과 선택지를 자유롭게 수정하고 마감 시간을 설정할 수 있습니다.';
    }
    if (savePollConfigBtn) {
      savePollConfigBtn.textContent = isNew ? '➕ 투표 생성하기' : '💾 투표 내용 저장';
    }
    if (modalPollId) {
      modalPollId.value = isNew ? '' : (poll.id || '');
    }

    if (pollTitleInput) {
      pollTitleInput.value = isNew ? '' : (poll.title || '어디로 갈까요? 후보 장소 투표');
      pollTitleInput.placeholder = isNew ? '예: 2차 뒤풀이 장소 투표' : '투표 제목 또는 질문을 직접 입력해 주세요';
    }
    if (pollDescInput) {
      pollDescInput.value = isNew ? '' : (poll.description || '');
    }

    // 선택 방식 라디오 (single vs multiple)
    const selType = poll.selection_type || 'single';
    const selRadios = document.querySelectorAll('input[name="modalSelectionType"]');
    selRadios.forEach(r => {
      r.checked = (r.value === selType);
    });

    if (pollDeadlineInput) {
      if (poll.deadline) {
        try {
          const d = new Date(poll.deadline);
          if (!isNaN(d.getTime())) {
            pollDeadlineInput.value = toLocalDatetimeInputString(d);
          } else {
            pollDeadlineInput.value = '';
          }
        } catch (e) {
          pollDeadlineInput.value = '';
        }
      } else {
        pollDeadlineInput.value = '';
      }
    }

    if (pollIsClosedCheck) {
      pollIsClosedCheck.checked = !!poll.is_closed;
    }

    // 삭제 버튼 표시 여부 (기존 투표 수정 시 표시)
    if (modalDeletePollBtn) {
      modalDeletePollBtn.style.display = isNew ? 'none' : 'inline-block';
    }

    // 커스텀 옵션 목록 초기화
    modalCustomOptions = isNew ? [] : (poll.custom_options || []).map(o => (typeof o === 'string' ? o : o.text));
    renderModalCustomOptionsList();

    // 후보 장소 선택 리스트 및 카테고리 일괄 선택 칩 렌더링
    const targetIds = isNew 
      ? places.map(p => p.id) 
      : (poll.candidate_ids || places.map(p => p.id));
    renderModalCandidatesPicker(targetIds, places);
    renderModalCategoryBatchChips(places);

    pollConfigModal.style.display = 'flex';
    if (pollTitleInput) pollTitleInput.focus();
  }

  function sortCandidatesPickerList() {
    if (!pollCandidatesPickerList) return;
    const items = Array.from(pollCandidatesPickerList.querySelectorAll('.poll-candidate-item'));
    if (items.length <= 1) return;

    items.sort((a, b) => {
      const aChecked = a.querySelector('input[type="checkbox"]')?.checked ? 1 : 0;
      const bChecked = b.querySelector('input[type="checkbox"]')?.checked ? 1 : 0;
      return bChecked - aChecked;
    });

    items.forEach(item => pollCandidatesPickerList.appendChild(item));
  }

  function updateModalCategoryBatchChipsState() {
    if (!modalCategoryBatchChips || !pollCandidatesPickerList) return;
    const chips = modalCategoryBatchChips.querySelectorAll('.modal-category-batch-chip');
    chips.forEach(chip => {
      const cat = chip.getAttribute('data-category');
      const cbs = Array.from(pollCandidatesPickerList.querySelectorAll(`input[type="checkbox"][data-category="${cat}"]`));
      if (cbs.length === 0) return;
      const allChecked = cbs.every(cb => cb.checked);

      if (allChecked) {
        chip.style.background = '#FEE2E2';
        chip.style.color = '#DC2626';
        chip.style.borderColor = '#F87171';
        chip.style.fontWeight = '700';
        chip.textContent = `${cat} 해제 ✕`;
      } else {
        chip.style.background = '#FFFFFF';
        chip.style.color = '#334155';
        chip.style.borderColor = '#CBD5E1';
        chip.style.fontWeight = '600';
        chip.textContent = `${cat} 선택`;
      }
    });
  }

  function renderModalCandidatesPicker(targetIds, places) {
    if (!pollCandidatesPickerList) return;
    pollCandidatesPickerList.innerHTML = '';

    if (places.length === 0) {
      pollCandidatesPickerList.innerHTML = `
        <div style="font-size: 0.8rem; color: #94A3B8; text-align: center; padding: 12px;">
          등록된 후보 장소가 없습니다.
        </div>
      `;
      return;
    }

    places.forEach(p => {
      const isChecked = targetIds.includes(p.id);
      const label = document.createElement('label');
      label.className = 'poll-candidate-item';
      label.style.cssText = 'display: flex; align-items: center; gap: 8px; padding: 5px 8px; cursor: pointer; border-radius: 6px; transition: background 0.15s;';
      label.innerHTML = `
        <input type="checkbox" value="${p.id}" data-category="${escapeHtml(p.category || '기타')}" ${isChecked ? 'checked' : ''} style="cursor: pointer;">
        <span style="font-weight: 600; font-size: 0.85rem; color: #1E293B; flex: 1;">${escapeHtml(p.place_name)}</span>
        <span style="font-size: 0.74rem; color: #64748B; background: #F1F5F9; padding: 2px 6px; border-radius: 4px;">${escapeHtml(p.category || '기타')}</span>
      `;

      const cb = label.querySelector('input[type="checkbox"]');
      if (cb) {
        cb.addEventListener('change', () => {
          sortCandidatesPickerList();
          updateModalCategoryBatchChipsState();
        });
      }

      pollCandidatesPickerList.appendChild(label);
    });

    sortCandidatesPickerList();
  }

  function renderModalCategoryBatchChips(places) {
    if (!modalCategoryBatchChips) return;
    modalCategoryBatchChips.innerHTML = '';

    const categories = Array.from(new Set(places.map(p => p.category || '기타')));
    if (categories.length === 0) return;

    categories.forEach(cat => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'modal-category-batch-chip';
      chip.style.cssText = 'display: inline-flex !important; align-items: center !important; justify-content: center !important; width: auto !important; max-width: fit-content !important; height: 28px !important; min-height: 28px !important; padding: 2px 10px !important; border-radius: 9999px !important; font-size: 0.74rem !important; font-weight: 600 !important; white-space: nowrap !important; cursor: pointer !important; box-shadow: 0 1px 2px rgba(0,0,0,0.04);';
      chip.setAttribute('data-category', cat);
      chip.textContent = `${cat} 선택`;

      chip.addEventListener('click', () => {
        if (!pollCandidatesPickerList) return;
        const cbs = Array.from(pollCandidatesPickerList.querySelectorAll(`input[type="checkbox"][data-category="${cat}"]`));
        if (cbs.length === 0) return;

        const allChecked = cbs.every(cb => cb.checked);
        cbs.forEach(cb => cb.checked = !allChecked);

        sortCandidatesPickerList();
        updateModalCategoryBatchChipsState();
        pollCandidatesPickerList.scrollTop = 0;
      });

      modalCategoryBatchChips.appendChild(chip);
    });

    updateModalCategoryBatchChipsState();
  }

  function renderModalCustomOptionsList() {
    if (!modalCustomOptionsList) return;
    modalCustomOptionsList.innerHTML = '';

    if (modalCustomOptions.length === 0) {
      modalCustomOptionsList.innerHTML = '<span style="font-size: 0.75rem; color: #94A3B8;">추가된 직접 작성 선택지가 없습니다.</span>';
      return;
    }

    modalCustomOptions.forEach((optText, idx) => {
      const row = document.createElement('div');
      row.style.cssText = 'display: flex; justify-content: space-between; align-items: center; background: #F1F5F9; padding: 4px 8px; border-radius: 6px; font-size: 0.8rem;';
      row.innerHTML = `
        <span style="font-weight: 600; color: #334155;">✏️ ${escapeHtml(optText)}</span>
        <button type="button" class="btn btn-xs" style="background: transparent; border: none; color: #EF4444; font-weight: bold; cursor: pointer; padding: 2px 6px;">✕</button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        modalCustomOptions.splice(idx, 1);
        renderModalCustomOptionsList();
      });
      modalCustomOptionsList.appendChild(row);
    });
  }

  function closePollConfigModal() {
    if (pollConfigModal) pollConfigModal.style.display = 'none';
  }

  // --- 이벤트 리스너 등록 ---
  if (directCreatePollGuideBtn) {
    directCreatePollGuideBtn.addEventListener('click', () => openPollConfigModal(true));
  }
  if (createFirstPollBtn) {
    createFirstPollBtn.addEventListener('click', () => openPollConfigModal(true));
  }
  if (addNewPollBtn) {
    addNewPollBtn.addEventListener('click', () => openPollConfigModal(true));
  }
  if (cardAddNewPollBtn) {
    cardAddNewPollBtn.addEventListener('click', () => openPollConfigModal(true));
  }
  if (openPollModalBtn) {
    openPollModalBtn.addEventListener('click', () => openPollConfigModal(false));
  }
  if (closePollModalBtn) {
    closePollModalBtn.addEventListener('click', closePollConfigModal);
  }
  if (cancelPollModalBtn) {
    cancelPollModalBtn.addEventListener('click', closePollConfigModal);
  }
  if (pollConfigModal) {
    pollConfigModal.addEventListener('click', (e) => {
      if (e.target === pollConfigModal) closePollConfigModal();
    });
  }

  if (modalAddCustomOptionBtn && modalCustomOptionInput) {
    const handleAddModalCustom = () => {
      const val = modalCustomOptionInput.value.trim();
      if (!val) return;
      modalCustomOptions.push(val);
      modalCustomOptionInput.value = '';
      renderModalCustomOptionsList();
    };
    modalAddCustomOptionBtn.addEventListener('click', handleAddModalCustom);
    modalCustomOptionInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddModalCustom();
      }
    });
  }

  if (quickAddPlaceBtn && quickAddPlaceSelect) {
    quickAddPlaceBtn.addEventListener('click', async () => {
      const placeId = quickAddPlaceSelect.value;
      if (!placeId) {
        showToast('추가할 장소를 선택해 주세요.');
        return;
      }
      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${activePollId}/options`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'place', place_id: placeId })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast(data.message);
          await loadMeetingData();
          currentPollMode = 'single';
          updatePollModeUI();
        } else {
          showToast(data.message || '장소 추가에 실패했습니다.');
        }
      } catch (e) {
        showToast('장소 추가 중 오류가 발생했습니다.');
      }
    });
  }

  if (quickAddCustomBtn && quickAddCustomInput) {
    const handleQuickAddCustom = async () => {
      const text = quickAddCustomInput.value.trim();
      if (!text) {
        showToast('추가할 선택지 내용을 입력해 주세요.');
        return;
      }
      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${activePollId}/options`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'custom', text: text })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          quickAddCustomInput.value = '';
          showToast(data.message);
          await loadMeetingData();
          currentPollMode = 'single';
          updatePollModeUI();
        } else {
          showToast(data.message || '선택지 추가에 실패했습니다.');
        }
      } catch (e) {
        showToast('선택지 추가 중 오류가 발생했습니다.');
      }
    };
    quickAddCustomBtn.addEventListener('click', handleQuickAddCustom);
    quickAddCustomInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleQuickAddCustom();
      }
    });
  }

  // 4. 모드 탭 클릭 이벤트 리스너
  if (tabModeSingle) {
    tabModeSingle.addEventListener('click', () => {
      currentPollMode = 'single';
      updatePollModeUI();
      renderVotingSection(currentMeeting);
    });
  }
  if (tabModeMultiple) {
    tabModeMultiple.addEventListener('click', () => {
      currentPollMode = 'multiple';
      updatePollModeUI();
      renderVotingSection(currentMeeting);
    });
  }
  if (tabModeAdd) {
    tabModeAdd.addEventListener('click', () => {
      currentPollMode = 'add';
      updatePollModeUI();
    });
  }

  if (pollSelectAllBtn && pollCandidatesPickerList) {
    pollSelectAllBtn.addEventListener('click', () => {
      pollCandidatesPickerList.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = true);
      sortCandidatesPickerList();
      updateModalCategoryBatchChipsState();
      pollCandidatesPickerList.scrollTop = 0;
    });
  }
  if (pollDeselectAllBtn && pollCandidatesPickerList) {
    pollDeselectAllBtn.addEventListener('click', () => {
      pollCandidatesPickerList.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
      sortCandidatesPickerList();
      updateModalCategoryBatchChipsState();
    });
  }

  if (clearDeadlineBtn && pollDeadlineInput) {
    clearDeadlineBtn.addEventListener('click', () => {
      pollDeadlineInput.value = '';
    });
  }

  if (deadlinePresetBtns) {
    deadlinePresetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        const now = new Date();
        let target = new Date();

        if (preset === '1h') {
          target = new Date(now.getTime() + 60 * 60 * 1000);
        } else if (preset === '3h') {
          target = new Date(now.getTime() + 3 * 60 * 60 * 1000);
        } else if (preset === 'today-18') {
          target.setHours(18, 0, 0, 0);
          if (target <= now) {
            target.setDate(target.getDate() + 1);
          }
        } else if (preset === 'today-2359') {
          target.setHours(23, 59, 0, 0);
        } else if (preset === 'tomorrow-12') {
          target.setDate(target.getDate() + 1);
          target.setHours(12, 0, 0, 0);
        }

        if (pollDeadlineInput) {
          pollDeadlineInput.value = toLocalDatetimeInputString(target);
        }
      });
    });
  }

  if (savePollConfigBtn) {
    savePollConfigBtn.addEventListener('click', async () => {
      const pollId = modalPollId ? modalPollId.value : '';
      const isNew = !pollId;
      const title = pollTitleInput ? pollTitleInput.value.trim() : '';
      const description = pollDescInput ? pollDescInput.value.trim() : '';
      const existingPoll = (currentMeeting?.polls || []).find(p => p.id === pollId);
      const isClosed = pollIsClosedCheck ? pollIsClosedCheck.checked : (existingPoll ? !!existingPoll.is_closed : false);
      const deadline = (pollDeadlineInput && pollDeadlineInput.value) ? pollDeadlineInput.value : null;

      const selRadio = document.querySelector('input[name="modalSelectionType"]:checked');
      const selectionType = selRadio ? selRadio.value : 'single';

      if (!title) {
        showToast('투표 제목 / 질문을 입력해 주세요.');
        if (pollTitleInput) pollTitleInput.focus();
        return;
      }

      const checkedPlaceIds = pollCandidatesPickerList
        ? Array.from(pollCandidatesPickerList.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value)
        : [];

      savePollConfigBtn.disabled = true;
      savePollConfigBtn.textContent = '저장 중...';

      const url = isNew ? `/api/meetings/${MEETING_ID}/polls` : `/api/meetings/${MEETING_ID}/polls/${pollId}`;
      const method = isNew ? 'POST' : 'PUT';

      try {
        const res = await fetch(url, {
          method: method,
          headers: {
            'Content-Type': 'application/json',
            'X-Host-Token': hostToken || ''
          },
          body: JSON.stringify({
            title: title,
            description: description,
            selection_type: selectionType,
            candidate_ids: checkedPlaceIds,
            custom_options: modalCustomOptions,
            deadline: deadline,
            is_closed: isClosed
          })
        });

        const data = await res.json();
        if (res.ok && data.success) {
          showToast(isNew ? '새 투표가 성공적으로 만들어졌습니다!' : '투표 내용이 성공적으로 저장되었습니다!');
          if (data.poll_id || (data.poll && data.poll.id)) {
            activePollId = data.poll_id || data.poll.id;
          }
          currentPollMode = selectionType;
          closePollConfigModal();
  loadMeetingData();
        } else {
          showToast(data.message || '투표 저장에 실패했습니다.');
        }
      } catch (err) {
        showToast('네트워크 오류가 발생했습니다.');
      } finally {
        savePollConfigBtn.disabled = false;
        savePollConfigBtn.textContent = isNew ? '➕ 투표 생성하기' : '💾 투표 내용 저장';
      }
    });
  }

  async function handleTogglePollClose(targetPollId) {
    const activePoll = (currentMeeting && currentMeeting.polls && currentMeeting.polls.find(p => p.id === (targetPollId || activePollId)))
      || (currentMeeting && currentMeeting.polls && currentMeeting.polls[0])
      || (currentMeeting && currentMeeting.poll);
    const pId = targetPollId || (activePoll && activePoll.id) || activePollId;
    if (!pId) {
      showToast('상태를 변경할 투표를 찾을 수 없습니다.');
      return;
    }

    const token = hostToken || (currentMeeting && currentMeeting.host_token) || localStorage.getItem(`host_token_${MEETING_ID}`) || '';

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${pId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': token
        },
        body: JSON.stringify({ host_token: token })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const msg = data.is_closed ? '투표가 마감되었습니다.' : '투표 마감이 해제되었습니다. 다시 참여할 수 있습니다.';
        showToast(data.message || msg);
        await loadMeetingData();
      } else {
        showToast(data.message || '투표 상태 변경에 실패했습니다.');
      }
    } catch (err) {
      showToast('투표 상태 변경 중 오류가 발생했습니다.');
    }
  }

  if (quickTogglePollStatusBtn) {
    quickTogglePollStatusBtn.addEventListener('click', async () => {
      await handleTogglePollClose(activePollId);
    });
  }

  async function handleDeleteCurrentPoll(targetPollId) {
    const pId = targetPollId || activePollId || (currentMeeting && currentMeeting.poll && currentMeeting.poll.id) || (currentMeeting && currentMeeting.polls && currentMeeting.polls[0] && currentMeeting.polls[0].id);
    if (!pId) {
      showToast('삭제할 투표를 찾을 수 없습니다.');
      return;
    }
    const currentPoll = (currentMeeting && currentMeeting.polls && currentMeeting.polls.find(p => p.id === pId)) || (currentMeeting && currentMeeting.poll);
    const pollTitle = (currentPoll && currentPoll.title) ? `'${currentPoll.title}'` : '현재 투표';
    const isPollClosed = currentPoll ? !!currentPoll.is_closed : false;
    const confirmMsg = isPollClosed
      ? `정말 마감된 ${pollTitle}를 삭제하시겠습니까?\n투표 내역과 결과가 모두 삭제됩니다.`
      : `정말 ${pollTitle}를 삭제하시겠습니까?\n투표 내역과 결과가 모두 삭제됩니다.`;

    if (!confirm(confirmMsg)) return;

    const token = hostToken || (currentMeeting && currentMeeting.host_token) || localStorage.getItem(`host_token_${MEETING_ID}`) || '';

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${pId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': token
        },
        body: JSON.stringify({ host_token: token })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('투표가 삭제되었습니다.');
        activePollId = null;
        await loadMeetingData();
      } else {
        showToast(data.message || '투표 삭제에 실패했습니다.');
      }
    } catch (err) {
      showToast('투표 삭제 중 오류가 발생했습니다.');
    }
  }

  if (deleteCurrentPollBtn) {
    deleteCurrentPollBtn.addEventListener('click', () => handleDeleteCurrentPoll());
  }

  if (closedBannerReopenPollBtn) {
    closedBannerReopenPollBtn.addEventListener('click', async () => {
      await handleTogglePollClose(activePollId);
    });
  }

  if (closedBannerDeletePollBtn) {
    closedBannerDeletePollBtn.addEventListener('click', () => handleDeleteCurrentPoll());
  }

  if (modalDeletePollBtn) {
    modalDeletePollBtn.addEventListener('click', async () => {
      const targetPollId = (modalPollId ? modalPollId.value : '') || activePollId;
      if (!targetPollId) return;
      if (!confirm('정말 이 투표를 삭제하시겠습니까?\n투표 내역과 결과가 모두 삭제됩니다.')) return;

      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${targetPollId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'X-Host-Token': hostToken || ''
          }
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast('투표가 삭제되었습니다.');
          closePollConfigModal();
          activePollId = null;
  loadMeetingData();
        } else {
          showToast(data.message || '투표 삭제에 실패했습니다.');
        }
      } catch (err) {
        showToast('투표 삭제 중 오류가 발생했습니다.');
      }
    });
  }

  // --- 체크된 후보들 일괄 투표 제출 ---
  async function submitCheckedVotes() {
    if (!currentMeeting) return;
    const pId = activePollId || (currentMeeting.polls && currentMeeting.polls[0] && currentMeeting.polls[0].id) || (currentMeeting.poll && currentMeeting.poll.id);
    if (!pId) {
      showToast('진행 중인 투표를 찾을 수 없습니다.');
      return;
    }

    let voterName = (localStorage.getItem('voter_name') || '').trim();
    if (!voterName) {
      showToast('투표 참여를 위해 참여자 닉네임을 먼저 입력해 주세요.');
      openGuestNicknameModal((savedNick) => {
        if (savedNick) {
          submitCheckedVotes();
        }
      });
      return;
    }

    const targetIds = Array.from(selectedVotePlaceIds);
    const mode = currentPollMode || 'single';

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${pId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_ids: targetIds,
          place_ids: targetIds,
          participant_id: participantId,
          participant_name: voterName,
          mode: mode
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (targetIds.length > 0) {
          showToast(`✅ ${targetIds.length}개 후보에 투표가 제출되었습니다!`);
        } else {
          showToast('내 투표가 취소되었습니다.');
        }
        await loadMeetingData();
      } else {
        showToast(data.message || '투표 제출에 실패했습니다.');
      }
    } catch (err) {
      showToast('투표 제출 중 오류가 발생했습니다.');
    }
  }

  if (submitVoteBtn) {
    submitVoteBtn.addEventListener('click', () => {
      submitCheckedVotes();
    });
  }

  // --- [REQ-5] 투표 결과 모달 렌더링 및 제어 ---
  function showPollResultModal(pollObj) {
    const p = pollObj || (currentMeeting && currentMeeting.polls && currentMeeting.polls.find(pl => pl.id === activePollId)) || (currentMeeting && currentMeeting.polls && currentMeeting.polls[0]) || (currentMeeting && currentMeeting.poll);
    if (!p) {
      showToast('조회할 투표 정보가 없습니다.');
      return;
    }

    const voteCounts = p.vote_counts || {};
    const voterNamesMap = p.voter_names_by_option || {};
    const allPlaces = (currentMeeting && currentMeeting.candidate_places) || [];
    const customOptions = p.custom_options || [];

    let pollPlaces = allPlaces;
    if (p.candidate_ids && Array.isArray(p.candidate_ids)) {
      pollPlaces = allPlaces.filter(pl => p.candidate_ids.includes(pl.id));
    }

    const items = [];
    pollPlaces.forEach(pl => {
      items.push({
        id: pl.id,
        name: pl.place_name,
        category: pl.category || '장소',
        count: voteCounts[pl.id] || 0,
        voters: voterNamesMap[pl.id] || []
      });
    });

    customOptions.forEach(opt => {
      items.push({
        id: opt.id,
        name: `✏️ ${opt.text}`,
        category: '직접 추가',
        count: voteCounts[opt.id] || 0,
        voters: voterNamesMap[opt.id] || []
      });
    });

    items.sort((a, b) => b.count - a.count);
    const totalVotes = items.reduce((sum, item) => sum + item.count, 0);

    if (pollResultWinnerBox && pollResultWinnerTitle && pollResultWinnerMeta) {
      const top = items[0];
      if (top && top.count > 0) {
        pollResultWinnerTitle.textContent = top.name;
        const pct = totalVotes > 0 ? Math.round((top.count / totalVotes) * 100) : 0;
        const voterText = top.voters.length > 0 ? ` · 투표자: ${top.voters.join(', ')}` : '';
        pollResultWinnerMeta.textContent = `${top.count}표 (${pct}%)${voterText}`;
        pollResultWinnerBox.style.display = 'block';
      } else {
        pollResultWinnerTitle.textContent = '아직 투표가 없습니다.';
        pollResultWinnerMeta.textContent = '참여자들의 투표가 집계되면 1위 결과가 표시됩니다.';
        pollResultWinnerBox.style.display = 'block';
      }
    }

    if (pollResultItemsList) {
      pollResultItemsList.innerHTML = '';
      if (items.length === 0) {
        pollResultItemsList.innerHTML = '<div style="text-align: center; color: #64748B; font-size: 0.85rem; padding: 20px;">등록된 후보 항목이 없습니다.</div>';
      } else {
        items.forEach((item, index) => {
          const pct = totalVotes > 0 ? Math.round((item.count / totalVotes) * 100) : 0;
          const rankEmoji = index === 0 && item.count > 0 ? '🥇 1위' : (index === 1 && item.count > 0 ? '🥈 2위' : (index === 2 && item.count > 0 ? '🥉 3위' : `${index + 1}위`));
          const row = document.createElement('div');
          row.style.cssText = 'background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 12px;';
          row.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 0.88rem; color: #1E293B;">
                <span style="font-size: 0.78rem; font-weight: 800; color: ${index === 0 && item.count > 0 ? '#D97706' : '#64748B'};">${rankEmoji}</span>
                <span>${escapeHtml(item.name)}</span>
                <span style="font-size: 0.72rem; color: #475569; background: #F1F5F9; border: 1px solid #CBD5E1; padding: 1px 6px; border-radius: 4px;">${escapeHtml(item.category)}</span>
              </div>
              <div style="font-weight: 800; font-size: 0.85rem; color: var(--primary);">
                ${item.count}표 <span style="font-size: 0.75rem; color: #64748B; font-weight: normal;">(${pct}%)</span>
              </div>
            </div>
            <div style="width: 100%; height: 6px; background: #E2E8F0; border-radius: 3px; overflow: hidden; margin-top: 4px;">
              <div style="width: ${pct}%; height: 100%; background: ${index === 0 && item.count > 0 ? 'var(--primary)' : '#94A3B8'}; border-radius: 3px; transition: width 0.3s ease;"></div>
            </div>
            ${item.voters.length > 0 ? `<div style="font-size: 0.72rem; color: #64748B; margin-top: 4px;">투표자: ${escapeHtml(item.voters.join(', '))}</div>` : ''}
          `;
          pollResultItemsList.appendChild(row);
        });
      }
    }

    if (pollResultModal) {
      pollResultModal.style.display = 'flex';
    }
  }

  function closePollResultModal() {
    if (pollResultModal) {
      pollResultModal.style.display = 'none';
    }
  }

  if (viewPollResultBtn) {
    viewPollResultBtn.addEventListener('click', () => {
      showPollResultModal();
    });
  }
  if (closePollResultModalBtn) {
    closePollResultModalBtn.addEventListener('click', closePollResultModal);
  }
  if (confirmPollResultModalBtn) {
    confirmPollResultModalBtn.addEventListener('click', closePollResultModal);
  }
  if (pollResultModal) {
    pollResultModal.addEventListener('click', (e) => {
      if (e.target === pollResultModal) closePollResultModal();
    });
  }

  // --- [REQ-5] 투표 수정 및 삭제 통합 관리 모달 제어 ---
  function openVoteManageModal() {
    const activePoll = (currentMeeting && currentMeeting.polls && currentMeeting.polls.find(p => p.id === activePollId)) || (currentMeeting && currentMeeting.polls && currentMeeting.polls[0]) || (currentMeeting && currentMeeting.poll);
    if (!activePoll) {
      showToast('투표 정보를 찾을 수 없습니다.');
      return;
    }

    if (!activePollId && activePoll.id) {
      activePollId = activePoll.id;
    }

    const isActuallyHost = Boolean((currentMeeting && currentMeeting.is_host) || hostToken || (currentMeeting && currentMeeting.host_token));
    const isHost = isHostModeActive() || isActuallyHost;
    if (!isHost) {
      showToast('투표 수정 및 삭제는 모임 주최자만 가능합니다.');
      return;
    }

    const isClosed = !!(activePoll.is_closed || activePoll.auto_closed || activePoll.status === 'closed');

    if (hostManagePollSection) {
      hostManagePollSection.style.display = 'flex';
    }
    if (hostToggleClosePollText) {
      hostToggleClosePollText.textContent = isClosed ? '🔓 투표 마감 해제 (다시 열기)' : '🔒 투표 조기 마감하기';
    }

    if (voteManageModal) {
      voteManageModal.style.display = 'flex';
    }
  }

  function closeVoteManageModal() {
    if (voteManageModal) {
      voteManageModal.style.display = 'none';
    }
  }

  if (manageVoteGroupBtn) {
    manageVoteGroupBtn.addEventListener('click', openVoteManageModal);
  }
  if (closeVoteManageModalBtn) {
    closeVoteManageModalBtn.addEventListener('click', closeVoteManageModal);
  }
  if (cancelVoteManageModalBtn) {
    cancelVoteManageModalBtn.addEventListener('click', closeVoteManageModal);
  }
  if (voteManageModal) {
    voteManageModal.addEventListener('click', (e) => {
      if (e.target === voteManageModal) closeVoteManageModal();
    });
  }

  if (cancelMyVoteActionBtn) {
    cancelMyVoteActionBtn.addEventListener('click', async () => {
      const activePoll = (currentMeeting && currentMeeting.polls && currentMeeting.polls.find(p => p.id === activePollId)) || (currentMeeting && currentMeeting.polls && currentMeeting.polls[0]) || (currentMeeting && currentMeeting.poll);
      const pId = activePoll ? activePoll.id : activePollId;
      if (!pId) return;

      if (!confirm('정말 내 투표 내역을 취소하고 삭제하시겠습니까?')) return;

      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/polls/${pId}/vote`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participant_id: participantId,
            action: 'delete'
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast('내 투표가 취소 및 삭제되었습니다.');
          closeVoteManageModal();
          await loadMeetingData();
        } else {
          showToast(data.message || '투표 삭제에 실패했습니다.');
        }
      } catch (err) {
        showToast('투표 취소 중 오류가 발생했습니다.');
      }
    });
  }

  if (hostEditPollActionBtn) {
    hostEditPollActionBtn.addEventListener('click', () => {
      closeVoteManageModal();
      openPollConfigModal(false);
    });
  }

  if (hostToggleClosePollActionBtn) {
    hostToggleClosePollActionBtn.addEventListener('click', async () => {
      closeVoteManageModal();
      await handleTogglePollClose(activePollId);
    });
  }

  if (hostDeletePollActionBtn) {
    hostDeletePollActionBtn.addEventListener('click', () => {
      closeVoteManageModal();
      handleDeleteCurrentPoll(activePollId);
    });
  }

  // --- [REQ-4] 후보 장소 목록 카테고리 좌우 스크롤 제어 ---
  if (catScrollLeftBtn && categoryTabs) {
    catScrollLeftBtn.addEventListener('click', () => {
      categoryTabs.scrollBy({ left: -140, behavior: 'smooth' });
    });
  }
  if (catScrollRightBtn && categoryTabs) {
    catScrollRightBtn.addEventListener('click', () => {
      categoryTabs.scrollBy({ left: 140, behavior: 'smooth' });
    });
  }

  // --- [REQ-06] 꼭 확인해야 할 소식 진입 안내 팝업 ---
  let hasShownPendingNoticeOnPageLoad = false;

  function checkPendingActionsAndNotify(meeting) {
    if (!meeting) return;
    const pendingModal = document.getElementById('pendingActionNoticeModal');
    const pendingList = document.getElementById('pendingNoticeList');
    const closeBtn = document.getElementById('closePendingNoticeModalBtn');
    const dismissBtn = document.getElementById('dismissPendingNoticeBtn');
    if (!pendingModal || !pendingList) return;

    // 페이지 진입 시 1회 노출 (단일 세션 내 폴링 반복 방지)
    if (hasShownPendingNoticeOnPageLoad) return;
    hasShownPendingNoticeOnPageLoad = true;

    const items = [];

    // 1. [모임 공지 / 소개 소식]
    const noticeContent = meeting.notice || meeting.announcement || meeting.host_notice;
    if (noticeContent && typeof noticeContent === 'string' && noticeContent.trim()) {
      items.push({
        type: 'host_notice',
        icon: '📢',
        badge: '공지사항',
        badgeBg: '#FEE2E2',
        badgeColor: '#B91C1C',
        badgeBorder: '#FCA5A5',
        title: '모임장 전달 사항',
        desc: escapeHtml(noticeContent.trim()),
        actionText: '공지 확인',
        targetTab: 'recommend'
      });
    } else {
      items.push({
        type: 'welcome_notice',
        icon: '✨',
        badge: '모임 안내',
        badgeBg: '#EEF2FF',
        badgeColor: '#4F46E5',
        badgeBorder: '#C7D2FE',
        title: meeting.title || '모임에 오신 것을 환영합니다',
        desc: `주최자 <b>${escapeHtml(meeting.host_nickname || '모임장')}</b>님과 함께하는 모임방입니다. 장소 추천과 일정을 확인해 보세요!`,
        actionText: '장소 추천 보기',
        targetTab: 'recommend'
      });
    }

    // 2. [모임 일정 조율 소식]
    const isDateConfirmed = (datePollData && datePollData.status === 'CONFIRMED') || (meeting.status === 'confirmed' && (meeting.confirmed_datetime || meeting.meeting_time && meeting.meeting_time !== '일정 조율 중'));
    if (isDateConfirmed) {
      const slotStr = datePollData?.confirmed_slot?.formatted || meeting.confirmed_datetime || meeting.meeting_time || '일시 확정';
      items.push({
        type: 'date_confirmed',
        icon: '🎉',
        badge: '일정 확정',
        badgeBg: '#ECFDF5',
        badgeColor: '#059669',
        badgeBorder: '#A7F3D0',
        title: '모임 일시가 최종 확정되었습니다!',
        desc: `📅 <b>${escapeHtml(slotStr)}</b>`,
        actionText: '일정 보기',
        targetTab: 'schedule',
        targetId: 'scheduleConfirmedBox'
      });
    } else if (datePollData && Array.isArray(datePollData.candidate_dates) && datePollData.candidate_dates.length > 0) {
      const effectiveNick = (typeof getEffectiveVoterNickname === 'function') ? getEffectiveVoterNickname() : (localStorage.getItem('voter_name') || '');
      const myPart = (datePollData.participants || []).find(p => p.nickname && effectiveNick && p.nickname.trim().toLowerCase() === effectiveNick.trim().toLowerCase());
      const hasVotedDate = (myPart && myPart.slots && myPart.slots.length > 0) || Boolean(localStorage.getItem(`allmeet_voted_date_poll_${meeting.id}`));
      const participantCount = (datePollData.participants || []).length;

      if (!hasVotedDate) {
        items.push({
          type: 'date_poll_need',
          icon: '📅',
          badge: '투표 필요',
          badgeBg: '#FEF3C7',
          badgeColor: '#D97706',
          badgeBorder: '#FDE68A',
          title: '모임 일정 투표에 참여해 주세요',
          desc: `현재 ${participantCount}명이 응답을 완료했습니다. 가능한 시간대를 선택해 주세요!`,
          actionText: '일정 투표하기',
          targetTab: 'schedule',
          targetId: 'scheduleCard'
        });
      } else {
        items.push({
          type: 'date_poll_voted',
          icon: '📅',
          badge: '조율 진행 중',
          badgeBg: '#EEF2FF',
          badgeColor: '#4F46E5',
          badgeBorder: '#C7D2FE',
          title: '일정 투표가 실시간 집계 중입니다',
          desc: `현재 ${participantCount}명이 참여하여 최적의 모임 시간을 찾고 있습니다.`,
          actionText: '현황 보기',
          targetTab: 'schedule',
          targetId: 'scheduleCard'
        });
      }
    }

    // 3. [장소 및 코스 소식]
    const schedule = meeting.confirmed_schedule || [];
    const hasConfirmedSchedule = schedule.length > 0 || (meeting.status === 'confirmed' && meeting.confirmed_place);
    if (hasConfirmedSchedule) {
      let placeDesc = '';
      if (schedule.length > 0) {
        placeDesc = schedule.map((s, i) => `${s.round_title || `${i + 1}차`}: ${s.place_name}`).join(' → ');
      } else if (meeting.confirmed_place) {
        placeDesc = `확정 장소: ${meeting.confirmed_place.place_name}`;
      }
      items.push({
        type: 'place_confirmed',
        icon: '🏆',
        badge: '장소 확정',
        badgeBg: '#ECFDF5',
        badgeColor: '#059669',
        badgeBorder: '#A7F3D0',
        title: '최종 모임 장소 & 코스 확정',
        desc: `📍 <b>${escapeHtml(placeDesc)}</b>`,
        actionText: '시간표 보기',
        targetTab: 'timetable',
        targetId: 'confirmedTimetableCard'
      });
    } else {
      const polls = meeting.polls || (meeting.poll ? [meeting.poll] : []);
      let activePoll = polls.find(p => !p.is_closed && p.status !== 'closed');
      if (activePoll) {
        const myVotes = activePoll.my_votes || [];
        const hasLocalVote = Boolean(
          localStorage.getItem(`allmeet_voted_poll_${activePoll.id}`) ||
          localStorage.getItem(`voted_place_${meeting.id}`)
        );
        if (myVotes.length === 0 && !hasLocalVote) {
          items.push({
            type: 'poll_need',
            icon: '🗳️',
            badge: '투표 필요',
            badgeBg: '#FEF3C7',
            badgeColor: '#D97706',
            badgeBorder: '#FDE68A',
            title: `[장소 투표] ${escapeHtml(activePoll.title || '후보 장소 투표')}`,
            desc: '원하는 모임 장소에 내 소중한 한 표를 투표해 주세요!',
            actionText: '투표하러 가기',
            targetTab: 'places',
            targetId: 'votingCard'
          });
        } else {
          items.push({
            type: 'poll_voted',
            icon: '🗳️',
            badge: '투표 완료',
            badgeBg: '#EEF2FF',
            badgeColor: '#4F46E5',
            badgeBorder: '#C7D2FE',
            title: '후보 장소 투표 참여 완료',
            desc: '실시간 투표 현황과 후보 장소를 지도에서 확인해 보세요.',
            actionText: '후보 장소 보기',
            targetTab: 'places',
            targetId: 'placeListCard'
          });
        }
      } else {
        items.push({
          type: 'recommend_info',
          icon: '📍',
          badge: '장소 추천',
          badgeBg: '#F5F3FF',
          badgeColor: '#7C3AED',
          badgeBorder: '#DDD6FE',
          title: '모임 맞춤 장소 추천 둘러보기',
          desc: '우리 모임에 어울리는 추천 장소를 살펴보고 후보로 등록해 보세요!',
          actionText: '추천 장소 보기',
          targetTab: 'recommend'
        });
      }
    }

    // 4. [정산 내역 소식]
    if (meeting.settlement && Array.isArray(meeting.settlement.expenses) && meeting.settlement.expenses.length > 0) {
      items.push({
        type: 'settlement',
        icon: '💰',
        badge: '정산 안내',
        badgeBg: '#FEF3C7',
        badgeColor: '#D97706',
        badgeBorder: '#FDE68A',
        title: '모임 정산 내역이 등록되었습니다',
        desc: '정산 금액과 송금 계좌 정보를 확인하고 정산을 완료해 주세요.',
        actionText: '정산 확인',
        targetTab: 'places',
        targetId: 'settlementCard'
      });
    }

    if (items.length === 0) return;

    // 항목 렌더링
    pendingList.innerHTML = '';
    items.forEach(it => {
      const div = document.createElement('div');
      div.className = 'pending-notice-card';
      div.style.cssText = 'background: #FFFFFF; border: 1.5px solid #E2E8F0; border-radius: 14px; padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03); transition: all 0.15s ease; box-sizing: border-box; width: 100%;';
      div.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 1.15rem; line-height: 1;">${it.icon}</span>
            <span style="font-size: 0.72rem; font-weight: 800; padding: 2.5px 8px; border-radius: 6px; background: ${it.badgeBg}; color: ${it.badgeColor}; border: 1px solid ${it.badgeBorder}; white-space: nowrap;">${it.badge}</span>
          </div>
          <button type="button" class="pending-action-go-btn" style="width: auto !important; min-width: auto !important; max-width: max-content; min-height: 30px !important; height: 30px; font-size: 0.76rem; padding: 4px 12px; font-weight: 800; white-space: nowrap; background: #EEF2FF; color: #4F46E5; border: 1px solid #C7D2FE; border-radius: 8px; cursor: pointer; transition: all 0.15s ease; box-shadow: 0 1px 3px rgba(79, 70, 229, 0.08); display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0;">
            ${it.actionText} →
          </button>
        </div>
        <div style="font-weight: 800; font-size: 0.94rem; color: #0F172A; letter-spacing: -0.01em; line-height: 1.35; width: 100%;">
          ${it.title}
        </div>
        <div style="font-size: 0.82rem; color: #475569; line-height: 1.5; word-break: keep-all; overflow-wrap: anywhere; width: 100%;">
          ${it.desc}
        </div>
      `;

      const goBtn = div.querySelector('.pending-action-go-btn');
      if (goBtn) {
        goBtn.addEventListener('mouseenter', () => {
          goBtn.style.background = '#4F46E5';
          goBtn.style.color = '#FFFFFF';
        });
        goBtn.addEventListener('mouseleave', () => {
          goBtn.style.background = '#EEF2FF';
          goBtn.style.color = '#4F46E5';
        });
        goBtn.addEventListener('click', () => {
          pendingModal.style.display = 'none';
          if (it.targetTab && typeof switchViewMode === 'function') {
            switchViewMode(it.targetTab);
            window.location.hash = it.targetTab;
          }
          if (it.targetId) {
            const targetEl = document.getElementById(it.targetId);
            if (targetEl) {
              setTimeout(() => {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            }
          }
        });
      }
      pendingList.appendChild(div);
    });

    const closeModal = () => {
      pendingModal.style.display = 'none';
      if (!window.location.hash && currentViewMode !== 'recommend') {
        switchViewMode('recommend');
      }
    };

    if (closeBtn) closeBtn.onclick = closeModal;
    if (dismissBtn) dismissBtn.onclick = closeModal;
    pendingModal.onclick = (e) => {
      if (e.target === pendingModal) closeModal();
    };

    // 약간의 딜레이 후 팝업 표시
    setTimeout(() => {
      pendingModal.style.display = 'flex';
    }, 450);
  }

  // --- 하단 시간표 확정 섹션 렌더링 (전체 확인 및 주최자 빌더) ---
  function renderConfirmSection(meeting) {
    const isConfirmed = (meeting.status === 'confirmed');
    const isHost = isHostModeActive();

    if (tabTimetableBadge) {
      tabTimetableBadge.style.display = isConfirmed ? 'inline-block' : 'none';
    }

    // 1. 이미 확정된 경우
    if (isConfirmed) {
      if (timetableNotReadyAlert) timetableNotReadyAlert.style.display = 'none';

      if (isHost && isEditingConfirmedTimetable) {
        // 주최자가 "시간표 다시 제작 / 수정"을 선택하여 편집 중인 상태
        if (confirmedTimetableCard) confirmedTimetableCard.style.display = 'none';
        if (confirmCard) confirmCard.style.display = 'block';
        if (executeConfirmBtn) executeConfirmBtn.textContent = '💾 확정 시간표 업데이트 저장';
        if (cancelTimetableEditBtn) cancelTimetableEditBtn.style.display = 'block';
        renderTimetableBuilder();
      } else {
        // 일반 확정된 시간표 조회 상태 (모든 참여자 대상)
        if (confirmCard) confirmCard.style.display = 'none';
        if (confirmedTimetableCard) confirmedTimetableCard.style.display = 'block';
        if (hostReopenConfirmBtnWrap) {
          hostReopenConfirmBtnWrap.style.display = isHost ? 'flex' : 'none';
        }
        renderConfirmedTimetable(meeting);
      }
      return;
    }

    // 2. 투표 진행 중인 경우: 시간표 카드는 숨김
    if (confirmedTimetableCard) confirmedTimetableCard.style.display = 'none';
    isEditingConfirmedTimetable = false;

    // 주최자가 아니면 확정 빌더 숨기고 참여자 안내 배너 표시
    if (!isHost) {
      if (confirmCard) confirmCard.style.display = 'none';
      if (timetableNotReadyAlert) timetableNotReadyAlert.style.display = 'block';
      return;
    }

    // 주최자인 경우 시간표 빌더 폼 활성화
    if (timetableNotReadyAlert) timetableNotReadyAlert.style.display = 'none';
    if (confirmCard) confirmCard.style.display = 'block';
    if (executeConfirmBtn) executeConfirmBtn.textContent = '🎯 이 시간표로 최종 확정하기';
    if (cancelTimetableEditBtn) cancelTimetableEditBtn.style.display = 'none';
    initTimetableRows(meeting);
    renderTimetableBuilder();
  }

  // 월·일(날짜)을 제외하고 시간 정보만 추출 (예: '2026-12-01 23:39' -> '23:39', '18:00 ~ 20:00' -> '18:00 ~ 20:00')
  function formatTimeOnly(timeStr) {
    if (!timeStr) return '';
    let s = String(timeStr).trim();
    if (s === '일시 미정' || s === '시간 미정') return s;
    // YYYY-MM-DD, YYYY.MM.DD, YYYY년 MM월 DD일 등 연월일 접두사 제거
    s = s.replace(/^(?:19|20)\d{2}[-./년]\s*\d{1,2}[-./월]\s*\d{1,2}[일]?[\sT]*/g, '').trim();
    // MM-DD, MM/DD, MM월 DD일 등 월일 접두사 제거
    s = s.replace(/^\d{1,2}[-./월]\s*\d{1,2}[일]?[\sT]*/g, '').trim();
    // 초 단위(:SS)가 포함되어 있다면 제거
    s = s.replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1');
    return s;
  }

  function renderConfirmedTimetable(meeting) {
    if (!confirmedTimetableList) return;
    confirmedTimetableList.innerHTML = '';

    let schedule = meeting.confirmed_schedule || [];
    if (schedule.length === 0 && meeting.confirmed_place) {
      schedule = [{
        round_title: '1차',
        time: formatTimeOnly(meeting.confirmed_datetime || '일시 미정'),
        place_name: meeting.confirmed_place.place_name,
        category: meeting.confirmed_place.category || '🍽️ 식사',
        memo: meeting.confirmed_place.memo || ''
      }];
    }

    if (schedule.length === 0) {
      confirmedTimetableList.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; padding: 12px; text-align: center;">확정된 시간표 정보가 없습니다.</div>';
      return;
    }

    const stepSymbols = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
    schedule.forEach((item, idx) => {
      const theme = getCategoryTheme(item.category || '기타');
      const timeDisplay = formatTimeOnly(item.time);
      const stepSymbol = stepSymbols[idx] || `${idx + 1}`;
      const rowDiv = document.createElement('div');
      rowDiv.className = 'timetable-card-item';
      rowDiv.innerHTML = `
        <div class="timetable-step-badge">${escapeHtml(item.round_title || `${idx + 1}차`)}</div>
        <div style="flex: 1; min-width: 0;">
          ${timeDisplay ? `<div class="timetable-time-pill">🕒 ${escapeHtml(timeDisplay)}</div>` : ''}
          <div class="timetable-place-name">
            <span>📍 ${escapeHtml(item.place_name)}</span>
            <span class="cat-badge" style="background-color: ${theme.bg}; color: ${theme.text}; border: 1px solid ${theme.border}; font-size: 0.72rem; padding: 2px 6px;">
              ${escapeHtml(item.category || '기타')}
            </span>
          </div>
          ${item.memo ? `<div class="timetable-memo">📝 ${escapeHtml(item.memo)}</div>` : ''}
        </div>
      `;
      confirmedTimetableList.appendChild(rowDiv);
    });

    // 확정 일정표 내 입금 계좌 퀵 정보 카드 연동
    const confirmedAccountQuickCard = document.getElementById('confirmedAccountQuickCard');
    const quickAccountBankText = document.getElementById('quickAccountBankText');
    const quickAccountNumberText = document.getElementById('quickAccountNumberText');
    const quickAccountHolderText = document.getElementById('quickAccountHolderText');
    const quickAccountTotalExpenseText = document.getElementById('quickAccountTotalExpenseText');
    const copyConfirmedAccountBtn = document.getElementById('copyConfirmedAccountBtn');
    const tossQuickSendBtn = document.getElementById('tossQuickSendBtn');

    const settlement = meeting.settlement || {};
    const hasAccount = Boolean(settlement.account_number && settlement.account_number.trim());

    if (confirmedAccountQuickCard) {
      if (hasAccount) {
        confirmedAccountQuickCard.style.display = 'block';
        if (quickAccountBankText) quickAccountBankText.textContent = `🏦 ${settlement.bank_name || '대표 계좌'}`;
        if (quickAccountNumberText) quickAccountNumberText.textContent = settlement.account_number;
        if (quickAccountHolderText) quickAccountHolderText.textContent = settlement.account_holder ? `(예금주: ${settlement.account_holder})` : '';
        if (quickAccountTotalExpenseText && settlement.total_expense) {
          quickAccountTotalExpenseText.textContent = `총 지출: ${parseInt(settlement.total_expense, 10).toLocaleString()}원`;
        }
        const cleanNum = String(settlement.account_number).replace(/[^0-9]/g, '');
        if (copyConfirmedAccountBtn) {
          copyConfirmedAccountBtn.onclick = async () => {
            try {
              await navigator.clipboard.writeText(cleanNum);
              showToast(`계좌번호(${cleanNum})가 복사되었습니다! (${settlement.bank_name || ''} ${settlement.account_holder || ''})`);
            } catch (err) {
              const ta = document.createElement('textarea');
              ta.value = cleanNum;
              document.body.appendChild(ta);
              ta.select();
              document.execCommand('copy');
              document.body.removeChild(ta);
              showToast(`계좌번호(${cleanNum})가 복사되었습니다!`);
            }
          };
        }
        if (tossQuickSendBtn) {
          const tossBank = settlement.bank_name || '';
          tossQuickSendBtn.href = `supertoss://send?bank=${encodeURIComponent(tossBank)}&account=${encodeURIComponent(cleanNum)}&amount=0`;
          tossQuickSendBtn.onclick = () => {
            navigator.clipboard.writeText(cleanNum).catch(() => {});
            showToast(`토스 앱으로 이동합니다. (미설치 시 복사된 계좌 ${cleanNum} 로 송금해 주세요)`);
          };
        }
      } else {
        confirmedAccountQuickCard.style.display = 'none';
      }
    }
  }

  function initTimetableRows(meeting, forceFromConfirmed = false) {
    if (timetableRows.length > 0 && !forceFromConfirmed) return;

    // 1. 이미 저장/확정된 일정(confirmed_schedule)이 있는 경우 이를 우선 복원
    if (meeting.confirmed_schedule && meeting.confirmed_schedule.length > 0) {
      timetableRows = meeting.confirmed_schedule.map(item => ({
        round_title: item.round_title || '1차',
        time: formatTimeOnly(item.time || ''),
        place_id: item.place_id || '',
        memo: item.memo || ''
      }));
      return;
    }

    // 2. 확정된 장소가 있는 경우 이를 기반으로 차수 생성
    const confirmedPlaces = getConfirmedPlaces(meeting);
    if (confirmedPlaces.length > 0) {
      timetableRows = confirmedPlaces.map((p, idx) => ({
        round_title: `${idx + 1}차`,
        time: idx === 0 ? formatTimeOnly(meeting.confirmed_datetime || '') : '',
        place_id: p.id,
        memo: p.memo || ''
      }));
      return;
    }

    // 3. 확정된 장소가 없는 미확정 초기 상태: 빈 차수 1개 생성 (임의의 미확정 후보 장소 자동 선택 방지)
    timetableRows = [
      { round_title: '1차', time: '', place_id: '', memo: '' }
    ];
  }

  function renderTimetableBuilder() {
    if (!timetableBuilderList) return;
    timetableBuilderList.innerHTML = '';

    const confirmedPlaces = getConfirmedPlaces(currentMeeting);

    timetableRows.forEach((row, idx) => {
      // row.place_id 유효성 검증: 확정된 장소만 선택 가능하므로, 목록에 없는 place_id는 정제
      if (row.place_id && !confirmedPlaces.some(p => p.id === row.place_id)) {
        row.place_id = confirmedPlaces.length === 1 ? confirmedPlaces[0].id : '';
      } else if (!row.place_id && confirmedPlaces.length === 1) {
        row.place_id = confirmedPlaces[0].id;
      }

      const rowItem = document.createElement('div');
      rowItem.className = 'timetable-builder-row';

      rowItem.innerHTML = `
        <div class="timetable-builder-header">
          <span class="timetable-builder-step">🚩 ${escapeHtml(row.round_title || `${idx + 1}차`)}</span>
          <div style="display: flex; gap: 4px; align-items: center;">
            ${idx > 0 ? `
              <button type="button" class="timetable-builder-move-btn tt-move-up-btn" data-index="${idx}" title="이 차수를 위로 이동">
                ▲ 위로
              </button>
            ` : ''}
            ${idx < timetableRows.length - 1 ? `
              <button type="button" class="timetable-builder-move-btn tt-move-down-btn" data-index="${idx}" title="이 차수를 아래로 이동">
                ▼ 아래로
              </button>
            ` : ''}
            ${timetableRows.length > 1 ? `
              <button type="button" class="timetable-builder-del-btn" data-index="${idx}" title="차수 삭제">
                🗑️
              </button>
            ` : ''}
          </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
          <div>
            <label class="form-label" style="font-size: 0.78rem;">차수 이름</label>
            <input type="text" class="input-text builder-title-input" data-index="${idx}" value="${escapeHtml(row.round_title)}" placeholder="예: 1차 식사" maxlength="20" style="padding: 6px 8px; font-size: 0.85rem;">
          </div>
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
              <label class="form-label" style="font-size: 0.78rem; margin-bottom: 0;">시간 (시:분)</label>
              <span style="font-size: 0.7rem; color: #7C3AED; font-weight: 600;">월·일 제외</span>
            </div>
            <div style="position: relative; display: flex; align-items: center;">
              <input type="text" class="input-text builder-time-input" data-index="${idx}" value="${escapeHtml(formatTimeOnly(row.time))}" placeholder="예: 18:00 또는 18:00 ~ 20:00" maxlength="30" style="padding: 6px 36px 6px 8px; font-size: 0.85rem; width: 100%; cursor: pointer;" title="클릭하여 시계 다이얼로 시간 선택">
              <button type="button" class="builder-clock-btn" data-index="${idx}" style="position: absolute; right: 4px; width: 28px; height: 28px; border: none; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; border-radius: 6px; color: #7C3AED; z-index: 2;" title="시계 다이얼로 시간 선택">
                🕒
              </button>
            </div>
          </div>
        </div>
        <div>
          <label class="form-label" style="font-size: 0.78rem;">모임 장소 선택 * <span style="font-size: 0.72rem; color: #7C3AED; font-weight: 600;">(확정된 장소만 선택 가능)</span></label>
          <select class="select-input builder-place-select" data-index="${idx}" style="padding: 7px 8px; font-size: 0.85rem; ${confirmedPlaces.length === 0 ? 'border-color: #FCA5A5; background-color: #FEF2F2;' : ''}">
            ${confirmedPlaces.length > 0 ? `
              <option value="">-- 확정된 장소 선택 --</option>
              ${confirmedPlaces.map(p => `
                <option value="${p.id}" ${row.place_id === p.id ? 'selected' : ''}>
                  👑 [확정] ${escapeHtml(p.place_name)} (${escapeHtml(p.category || '기타')})
                </option>
              `).join('')}
            ` : `
              <option value="">⚠️ 확정된 장소가 없습니다</option>
            `}
          </select>
          ${confirmedPlaces.length === 0 ? `
            <div style="font-size: 0.74rem; color: #DC2626; margin-top: 4px; display: flex; align-items: center; gap: 4px;">
              <span>⚠️ 아직 확정된 장소가 없습니다. '후보 장소 & 투표' 탭에서 먼저 장소를 확정(👑 Pick 확정)해 주세요.</span>
            </div>
          ` : ''}
        </div>
        <div>
          <label class="form-label" style="font-size: 0.78rem;">세부 메모 / 비고 (선택)</label>
          <input type="text" class="input-text builder-memo-input" data-index="${idx}" value="${escapeHtml(row.memo)}" placeholder="예: 단체 룸 예약 완료, 8인석" maxlength="60" style="padding: 6px 8px; font-size: 0.85rem;">
        </div>
      `;

      timetableBuilderList.appendChild(rowItem);
    });

    // 빌더 내부 입력 이벤트 바인딩
    document.querySelectorAll('.builder-title-input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const i = parseInt(e.target.dataset.index, 10);
        if (timetableRows[i]) timetableRows[i].round_title = e.target.value;
      });
    });

    document.querySelectorAll('.builder-time-input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const i = parseInt(e.target.dataset.index, 10);
        if (timetableRows[i]) timetableRows[i].time = e.target.value;
      });
      inp.addEventListener('blur', (e) => {
        const i = parseInt(e.target.dataset.index, 10);
        const cleaned = formatTimeOnly(e.target.value);
        if (e.target.value !== cleaned) {
          e.target.value = cleaned;
        }
        if (timetableRows[i]) timetableRows[i].time = cleaned;
      });
      inp.addEventListener('click', (e) => {
        const i = parseInt(e.target.dataset.index, 10);
        openClockTimePickerModal(i);
      });
    });

    document.querySelectorAll('.builder-clock-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const i = parseInt(btn.dataset.index, 10);
        openClockTimePickerModal(i);
      });
    });

    document.querySelectorAll('.builder-place-select').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const i = parseInt(e.target.dataset.index, 10);
        if (timetableRows[i]) {
          timetableRows[i].place_id = e.target.value;
          const confirmedPlaces = getConfirmedPlaces(currentMeeting);
          const targetPlace = confirmedPlaces.find(p => p.id === e.target.value) || (currentMeeting?.candidate_places || []).find(p => p.id === e.target.value);
          if (targetPlace && targetPlace.memo && !timetableRows[i].memo) {
            timetableRows[i].memo = targetPlace.memo;
          }
          renderTimetableBuilder();
        }
      });
    });


    document.querySelectorAll('.builder-memo-input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const i = parseInt(e.target.dataset.index, 10);
        if (timetableRows[i]) timetableRows[i].memo = e.target.value;
      });
    });

    // 순서 변경: 위로 이동
    document.querySelectorAll('.tt-move-up-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        syncTimetableInputs();
        const i = parseInt(btn.dataset.index, 10);
        if (i > 0) {
          const temp = timetableRows[i];
          timetableRows[i] = timetableRows[i - 1];
          timetableRows[i - 1] = temp;
          renderTimetableBuilder();
        }
      });
    });

    // 순서 변경: 아래로 이동
    document.querySelectorAll('.tt-move-down-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        syncTimetableInputs();
        const i = parseInt(btn.dataset.index, 10);
        if (i < timetableRows.length - 1) {
          const temp = timetableRows[i];
          timetableRows[i] = timetableRows[i + 1];
          timetableRows[i + 1] = temp;
          renderTimetableBuilder();
        }
      });
    });

    // 차수 삭제
    document.querySelectorAll('.timetable-builder-del-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        syncTimetableInputs();
        const i = parseInt(btn.dataset.index, 10);
        timetableRows.splice(i, 1);
        renderTimetableBuilder();
      });
    });
  }

  function syncTimetableInputs() {
    document.querySelectorAll('.builder-title-input').forEach(inp => {
      const i = parseInt(inp.dataset.index, 10);
      if (timetableRows[i]) timetableRows[i].round_title = inp.value.trim();
    });
    document.querySelectorAll('.builder-time-input').forEach(inp => {
      const i = parseInt(inp.dataset.index, 10);
      if (timetableRows[i]) timetableRows[i].time = formatTimeOnly(inp.value.trim());
    });
    document.querySelectorAll('.builder-place-select').forEach(sel => {
      const i = parseInt(sel.dataset.index, 10);
      if (timetableRows[i]) timetableRows[i].place_id = sel.value;
    });
    document.querySelectorAll('.builder-memo-input').forEach(inp => {
      const i = parseInt(inp.dataset.index, 10);
      if (timetableRows[i]) timetableRows[i].memo = inp.value.trim();
    });
  }

  // ==========================================
  // 🕒 아날로그/다이얼 시계 시간 선택 모달 매니저
  // ==========================================
  let clockTargetRowIndex = null;
  let clockMode = 'hour'; // 'hour' | 'minute'
  let clockIsPm = true;
  let clockSelectedHour = 18; // 1 ~ 12
  let clockSelectedMinute = 0; // 0 ~ 59

  const clockModal = document.getElementById('clockTimePickerModal');
  const closeClockBtn = document.getElementById('closeClockModalBtn');
  const clockCancelBtn = document.getElementById('clockCancelBtn');
  const clockApplyBtn = document.getElementById('clockApplyBtn');
  const clockAmBtn = document.getElementById('clockAmBtn');
  const clockPmBtn = document.getElementById('clockPmBtn');
  const clockDisplayHour = document.getElementById('clockDisplayHour');
  const clockDisplayMinute = document.getElementById('clockDisplayMinute');
  const clockModeHourBtn = document.getElementById('clockModeHourBtn');
  const clockModeMinuteBtn = document.getElementById('clockModeMinuteBtn');
  const clockFaceContainer = document.getElementById('clockFaceContainer');
  const clockHandLine = document.getElementById('clockHandLine');
  const clockHandThumb = document.getElementById('clockHandThumb');
  const clockNumbersWrap = document.getElementById('clockNumbersWrap');

  function parseInitialTimeToClock(rawStr) {
    if (!rawStr) return { hour: 6, minute: 0, isPm: true };
    const str = String(rawStr).trim();
    const m24 = str.match(/(\d{1,2}):(\d{2})/);
    if (m24) {
      let h = parseInt(m24[1], 10);
      let m = parseInt(m24[2], 10);
      const isPm = h >= 12;
      let displayH = h % 12 === 0 ? 12 : h % 12;
      return { hour: displayH, minute: m, isPm };
    }
    const isPm = str.includes('오후') || (!str.includes('오전') && str.includes('밤'));
    const hMatch = str.match(/(\d{1,2})\s*시/);
    const mMatch = str.match(/(\d{1,2})\s*분/);
    let h = hMatch ? parseInt(hMatch[1], 10) : 6;
    let m = mMatch ? parseInt(mMatch[1], 10) : 0;
    if (h > 12) {
      return { hour: h % 12 === 0 ? 12 : h % 12, minute: m, isPm: true };
    }
    return { hour: h || 6, minute: m || 0, isPm };
  }

  function openClockTimePickerModal(rowIdx) {
    if (!clockModal) return;
    clockTargetRowIndex = rowIdx;
    const curTimeVal = (timetableRows[rowIdx] && timetableRows[rowIdx].time) || '';
    const parsed = parseInitialTimeToClock(curTimeVal);
    clockSelectedHour = parsed.hour;
    clockSelectedMinute = parsed.minute;
    clockIsPm = parsed.isPm;
    clockMode = 'hour';

    updateClockHeaderDisplay();
    renderClockDialFace();
    clockModal.style.display = 'flex';
  }

  function closeClockTimePickerModal() {
    if (clockModal) clockModal.style.display = 'none';
    clockTargetRowIndex = null;
  }

  function updateClockHeaderDisplay() {
    if (clockAmBtn && clockPmBtn) {
      if (clockIsPm) {
        clockPmBtn.style.background = '#7C3AED';
        clockPmBtn.style.color = '#FFFFFF';
        clockPmBtn.style.borderColor = '#7C3AED';
        clockAmBtn.style.background = '#FFFFFF';
        clockAmBtn.style.color = '#64748B';
        clockAmBtn.style.borderColor = '#CBD5E1';
      } else {
        clockAmBtn.style.background = '#7C3AED';
        clockAmBtn.style.color = '#FFFFFF';
        clockAmBtn.style.borderColor = '#7C3AED';
        clockPmBtn.style.background = '#FFFFFF';
        clockPmBtn.style.color = '#64748B';
        clockPmBtn.style.borderColor = '#CBD5E1';
      }
    }

    let h24 = clockSelectedHour % 12;
    if (clockIsPm) h24 += 12;
    if (clockDisplayHour) {
      clockDisplayHour.textContent = String(h24).padStart(2, '0');
      if (clockMode === 'hour') {
        clockDisplayHour.style.background = '#EDE9FE';
        clockDisplayHour.style.color = '#7C3AED';
      } else {
        clockDisplayHour.style.background = 'transparent';
        clockDisplayHour.style.color = '#64748B';
      }
    }
    if (clockDisplayMinute) {
      clockDisplayMinute.textContent = String(clockSelectedMinute).padStart(2, '0');
      if (clockMode === 'minute') {
        clockDisplayMinute.style.background = '#EDE9FE';
        clockDisplayMinute.style.color = '#7C3AED';
      } else {
        clockDisplayMinute.style.background = 'transparent';
        clockDisplayMinute.style.color = '#64748B';
      }
    }

    if (clockModeHourBtn && clockModeMinuteBtn) {
      if (clockMode === 'hour') {
        clockModeHourBtn.style.background = '#7C3AED';
        clockModeHourBtn.style.color = '#FFFFFF';
        clockModeHourBtn.style.border = 'none';
        clockModeMinuteBtn.style.background = '#FFFFFF';
        clockModeMinuteBtn.style.color = '#64748B';
        clockModeMinuteBtn.style.border = '1px solid #CBD5E1';
      } else {
        clockModeMinuteBtn.style.background = '#7C3AED';
        clockModeMinuteBtn.style.color = '#FFFFFF';
        clockModeMinuteBtn.style.border = 'none';
        clockModeHourBtn.style.background = '#FFFFFF';
        clockModeHourBtn.style.color = '#64748B';
        clockModeHourBtn.style.border = '1px solid #CBD5E1';
      }
    }
  }

  function renderClockDialFace() {
    if (!clockNumbersWrap || !clockHandLine || !clockHandThumb) return;
    clockNumbersWrap.innerHTML = '';

    const R = 78;
    const cx = 110;
    const cy = 110;

    let angleDeg = 0;

    if (clockMode === 'hour') {
      angleDeg = (clockSelectedHour % 12) * 30;

      for (let h = 1; h <= 12; h++) {
        const deg = h * 30;
        const rad = (deg - 90) * Math.PI / 180;
        const x = cx + R * Math.cos(rad);
        const y = cy + R * Math.sin(rad);

        const isSelected = (h % 12) === (clockSelectedHour % 12);
        const numEl = document.createElement('div');
        numEl.className = 'clock-number-item';
        numEl.dataset.hour = String(h);
        numEl.style.cssText = `
          position: absolute;
          left: ${x}px;
          top: ${y}px;
          width: 28px;
          height: 28px;
          margin-left: -14px;
          margin-top: -14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.88rem;
          font-weight: ${isSelected ? '900' : '700'};
          color: ${isSelected ? '#FFFFFF' : '#334155'};
          background: ${isSelected ? '#7C3AED' : 'transparent'};
          border-radius: 50%;
          cursor: pointer;
          transition: all 0.15s ease;
          z-index: 10;
        `;
        numEl.textContent = String(h);

        numEl.addEventListener('click', (e) => {
          e.stopPropagation();
          clockSelectedHour = h;
          clockMode = 'minute';
          updateClockHeaderDisplay();
          renderClockDialFace();
        });

        clockNumbersWrap.appendChild(numEl);
      }
    } else {
      angleDeg = (clockSelectedMinute % 60) * 6;

      for (let m = 0; m < 60; m += 5) {
        const deg = m * 6;
        const rad = (deg - 90) * Math.PI / 180;
        const x = cx + R * Math.cos(rad);
        const y = cy + R * Math.sin(rad);

        const isSelected = Math.round(clockSelectedMinute / 5) * 5 === m;
        const numEl = document.createElement('div');
        numEl.className = 'clock-number-item';
        numEl.dataset.minute = String(m);
        numEl.style.cssText = `
          position: absolute;
          left: ${x}px;
          top: ${y}px;
          width: 28px;
          height: 28px;
          margin-left: -14px;
          margin-top: -14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.78rem;
          font-weight: ${isSelected ? '900' : '700'};
          color: ${isSelected ? '#FFFFFF' : '#334155'};
          background: ${isSelected ? '#7C3AED' : 'transparent'};
          border-radius: 50%;
          cursor: pointer;
          transition: all 0.15s ease;
          z-index: 10;
        `;
        numEl.textContent = String(m).padStart(2, '0');

        numEl.addEventListener('click', (e) => {
          e.stopPropagation();
          clockSelectedMinute = m;
          updateClockHeaderDisplay();
          renderClockDialFace();
        });

        clockNumbersWrap.appendChild(numEl);
      }
    }

    const handRad = (angleDeg - 90) * Math.PI / 180;
    const thumbX = cx + R * Math.cos(handRad);
    const thumbY = cy + R * Math.sin(handRad);

    clockHandLine.style.transform = `translate(-50%, 0) rotate(${angleDeg + 180}deg)`;
    clockHandThumb.style.left = `${thumbX}px`;
    clockHandThumb.style.top = `${thumbY}px`;
  }

  if (clockFaceContainer) {
    clockFaceContainer.addEventListener('click', (e) => {
      const rect = clockFaceContainer.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      const dx = clickX - 110;
      const dy = clickY - 110;

      let angle = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;

      if (clockMode === 'hour') {
        let hour = Math.round(angle / 30) % 12;
        if (hour === 0) hour = 12;
        clockSelectedHour = hour;
        clockMode = 'minute';
      } else {
        let min = Math.round(angle / 6) % 60;
        min = Math.round(min / 5) * 5 % 60;
        clockSelectedMinute = min;
      }

      updateClockHeaderDisplay();
      renderClockDialFace();
    });
  }

  if (clockAmBtn && clockPmBtn) {
    clockAmBtn.addEventListener('click', () => {
      clockIsPm = false;
      updateClockHeaderDisplay();
    });
    clockPmBtn.addEventListener('click', () => {
      clockIsPm = true;
      updateClockHeaderDisplay();
    });
  }

  if (clockDisplayHour) {
    clockDisplayHour.addEventListener('click', () => {
      clockMode = 'hour';
      updateClockHeaderDisplay();
      renderClockDialFace();
    });
  }
  if (clockDisplayMinute) {
    clockDisplayMinute.addEventListener('click', () => {
      clockMode = 'minute';
      updateClockHeaderDisplay();
      renderClockDialFace();
    });
  }

  if (clockModeHourBtn) {
    clockModeHourBtn.addEventListener('click', () => {
      clockMode = 'hour';
      updateClockHeaderDisplay();
      renderClockDialFace();
    });
  }
  if (clockModeMinuteBtn) {
    clockModeMinuteBtn.addEventListener('click', () => {
      clockMode = 'minute';
      updateClockHeaderDisplay();
      renderClockDialFace();
    });
  }

  document.querySelectorAll('.clock-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.time;
      if (!t) return;
      const [hStr, mStr] = t.split(':');
      let h = parseInt(hStr, 10);
      let m = parseInt(mStr, 10);
      clockIsPm = h >= 12;
      clockSelectedHour = h % 12 === 0 ? 12 : h % 12;
      clockSelectedMinute = m;
      updateClockHeaderDisplay();
      renderClockDialFace();
    });
  });

  if (closeClockBtn) closeClockBtn.addEventListener('click', closeClockTimePickerModal);
  if (clockCancelBtn) clockCancelBtn.addEventListener('click', closeClockTimePickerModal);
  if (clockModal) {
    clockModal.addEventListener('click', (e) => {
      if (e.target === clockModal) closeClockTimePickerModal();
    });
  }

  if (clockApplyBtn) {
    clockApplyBtn.addEventListener('click', () => {
      if (clockTargetRowIndex === null) {
        closeClockTimePickerModal();
        return;
      }
      let h24 = clockSelectedHour % 12;
      if (clockIsPm) h24 += 12;
      const timeStr = `${String(h24).padStart(2, '0')}:${String(clockSelectedMinute).padStart(2, '0')}`;

      if (timetableRows[clockTargetRowIndex]) {
        timetableRows[clockTargetRowIndex].time = timeStr;
      }
      const inp = document.querySelector(`.builder-time-input[data-index="${clockTargetRowIndex}"]`);
      if (inp) {
        inp.value = timeStr;
      }

      showToast(`🕒 시간이 ${timeStr} (${clockIsPm ? '오후' : '오전'} ${clockSelectedHour}시${clockSelectedMinute > 0 ? ' ' + clockSelectedMinute + '분' : ''})로 설정되었습니다.`);
      closeClockTimePickerModal();
    });
  }

  if (addTimetableRowBtn) {
    addTimetableRowBtn.addEventListener('click', () => {
      syncTimetableInputs();
      const nextNum = timetableRows.length + 1;
      timetableRows.push({
        round_title: `${nextNum}차`,
        time: '',
        place_id: '',
        memo: ''
      });
      renderTimetableBuilder();
    });
  }

  if (executeConfirmBtn) {
    executeConfirmBtn.addEventListener('click', async () => {
      syncTimetableInputs();

      const confirmedPlaces = getConfirmedPlaces(currentMeeting);
      const validRows = timetableRows.filter(r => r.place_id && confirmedPlaces.some(p => p.id === r.place_id));
      if (validRows.length === 0) {
        if (confirmedPlaces.length === 0) {
          showToast(`⚠️ 확정된 장소가 없습니다. '후보 장소 & 투표' 탭에서 먼저 장소를 확정(👑 Pick 확정)해 주세요.`);
        } else {
          showToast('확정된 장소 목록 중에서 모임 장소를 최소 1곳 이상 선택해 주세요.');
        }
        return;
      }

      const confirmMsg = isEditingConfirmedTimetable
        ? `총 ${validRows.length}개의 일정으로 모임 시간표를 업데이트 확정하시겠습니까?`
        : `총 ${validRows.length}개의 일정으로 모임 시간표를 최종 확정하시겠습니까?\n확정 후에는 모든 참여자에게 전체 시간표가 공개됩니다.`;

      if (!confirm(confirmMsg)) {
        return;
      }

      const schedulePayload = validRows.map((r, idx) => {
        const place = confirmedPlaces.find(p => p.id === r.place_id) || (currentMeeting?.candidate_places || []).find(p => p.id === r.place_id);
        return {
          round_title: r.round_title || `${idx + 1}차`,
          time: r.time,
          place_id: r.place_id,
          place_name: place ? place.place_name : '선택한 장소',
          category: place ? place.category : '🍽️ 식사',
          memo: r.memo
        };
      });

      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/confirm`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Host-Token': hostToken
          },
          body: JSON.stringify({
            schedule: schedulePayload
          })
        });

        const data = await res.json();
        if (res.ok && data.success) {
          showToast('🎉 모임 시간표 및 장소가 성공적으로 확정되었습니다!');
          isEditingConfirmedTimetable = false;
          timetableRows = [];
          switchViewMode('timetable');
          window.location.hash = 'timetable';
  loadMeetingData();
        } else {
          showToast(data.message || '시간표 확정에 실패했습니다.');
        }
      } catch (err) {
        showToast('시간표 확정 중 오류가 발생했습니다.');
      }
    });
  }

  if (editConfirmedTimetableBtn) {
    editConfirmedTimetableBtn.addEventListener('click', () => {
      isEditingConfirmedTimetable = true;
      initTimetableRows(currentMeeting, true);
      renderConfirmSection(currentMeeting);
      const ttElem = document.getElementById('viewSectionTimetable');
      if (ttElem) ttElem.scrollIntoView({ behavior: 'smooth' });
    });
  }

  if (cancelTimetableEditBtn) {
    cancelTimetableEditBtn.addEventListener('click', () => {
      isEditingConfirmedTimetable = false;
      renderConfirmSection(currentMeeting);
    });
  }

  async function handleReopenConfirm() {
    if (!confirm('장소 및 시간표 확정을 취소하고 참여자 투표를 다시 재개하시겠습니까?\n모든 참여자가 다시 투표할 수 있게 되며, 시간표 확정 내용이 초기화됩니다.')) {
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/unconfirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': hostToken
        },
        body: JSON.stringify({ host_token: hostToken })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast('장소 및 시간표 확정이 취소되어 참여자 투표가 재개되었습니다.');
        isEditingConfirmedTimetable = false;
        timetableRows = [];
        await loadMeetingData();
        switchViewMode('places');
        window.location.hash = 'places';
      } else {
        showToast(data.message || '확정 취소에 실패했습니다.');
      }
    } catch (err) {
      console.error(err);
      showToast('확정 취소 처리 중 오류가 발생했습니다.');
    }
  }

  if (reopenConfirmBtn) {
    reopenConfirmBtn.addEventListener('click', handleReopenConfirm);
  }

  if (cancelConfirmFromEditBtn) {
    cancelConfirmFromEditBtn.addEventListener('click', handleReopenConfirm);
  }

  // 👑 모임장 Pick 직권 확정 취소 / 개별 장소 확정 취소
  async function handleHostUnpick(placeId, placeName) {
    if (!confirm(`'${placeName}' 장소의 확정을 취소하시겠습니까?\n\n확정이 취소되면 후보 장소 투표 및 시간표 작성을 다시 진행할 수 있습니다.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/places/${placeId}/unconfirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': hostToken
        },
        body: JSON.stringify({ host_token: hostToken })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || `🎉 '${placeName}' 장소 확정이 취소되었습니다.`);
        await loadMeetingData();
      } else {
        showToast(data.message || '장소 확정 취소에 실패했습니다.');
      }
    } catch (err) {
      console.error(err);
      showToast('장소 확정 취소 처리 중 오류가 발생했습니다.');
    }
  }

  // --- 후보 장소 삭제 처리 ---
  // 👑 모임장 Pick 직권 확정 (REQ-04)
  async function handleHostPick(placeId, placeName) {
    if (!confirm(`[👑 모임장 Pick 직권 확정]\n\n'${placeName}' 장소를 모임장 권한으로 즉시 최종 확정하시겠습니까?\n\n투표 동점이나 지연 시 모임장이 신속하게 약속을 확정할 수 있습니다.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': hostToken
        },
        body: JSON.stringify({ place_id: placeId })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`🎉 '${placeName}'(이)가 모임장 Pick으로 최종 확정되었습니다!`);
  loadMeetingData();
      } else {
        showToast(data.message || '모임장 Pick 확정에 실패했습니다.');
      }
    } catch (err) {
      showToast('확정 처리 중 오류가 발생했습니다.');
    }
  }

  async function handleDeletePlace(placeId, placeName) {
    if (!confirm(`'${placeName}' 장소를 후보 목록에서 삭제하시겠습니까?\n(해당 장소에 대한 투표 및 시간표 등록 내역도 함께 정리됩니다)`)) {
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/places/${placeId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (localStorage.getItem(`voted_place_${MEETING_ID}`) === placeId) {
          localStorage.removeItem(`voted_place_${MEETING_ID}`);
        }
        showToast(data.message || '후보 장소가 삭제되었습니다.');
  loadMeetingData();
      } else {
        showToast(data.message || '장소 삭제에 실패했습니다.');
      }
    } catch (err) {
      showToast('장소 삭제 중 오류가 발생했습니다.');
    }
  }

  // --- 후보 장소 확정 팝업 모달 (후보 목록에서 체크하여 확정) ---
  let currentConfirmPlacesTab = 'ALL'; // 'ALL' | poll.id | 'TARGET'
  let selectedConfirmPlaceIds = new Set();

  function getPlaceVoters(place, meeting) {
    const voterSet = new Set();
    if (!place || !meeting) return [];

    // 1. 투표(polls) 결과 맵에서 투표자 이름 추출
    const polls = (meeting.polls && Array.isArray(meeting.polls))
      ? meeting.polls
      : (meeting.poll ? [meeting.poll] : []);

    polls.forEach(pl => {
      const vMap = pl.voter_names_by_option || {};
      if (Array.isArray(vMap[place.id])) {
        vMap[place.id].forEach(name => {
          if (name && typeof name === 'string' && name.trim()) voterSet.add(name.trim());
        });
      }
    });

    // 2. 장소 자체의 votes 또는 voters 배열에서 추출
    if (Array.isArray(place.votes)) {
      place.votes.forEach(v => {
        const name = typeof v === 'string' ? v : (v && v.name ? v.name : '');
        if (name && name.trim()) voterSet.add(name.trim());
      });
    }
    if (Array.isArray(place.voters)) {
      place.voters.forEach(v => {
        const name = typeof v === 'string' ? v : (v && v.name ? v.name : '');
        if (name && name.trim()) voterSet.add(name.trim());
      });
    }

    return Array.from(voterSet);
  }

  function isPlaceVotingTarget(place, meeting) {
    if (!place) return false;
    if (place.is_voting_target === false) return false;

    // 현재 활성화된 투표에 candidate_ids가 지정되어 있는 경우 체크
    const activePoll = (meeting && meeting.polls && meeting.polls.find(pl => pl.id === activePollId))
      || (meeting && meeting.polls && meeting.polls[0])
      || (meeting && meeting.poll);

    if (activePoll && Array.isArray(activePoll.candidate_ids) && activePoll.candidate_ids.length > 0) {
      return activePoll.candidate_ids.includes(place.id);
    }
    return true;
  }

  function getPlaceVoteCountForConfirm(place, meeting, pollId) {
    if (!place || !meeting) return 0;
    const polls = (meeting.polls && Array.isArray(meeting.polls) && meeting.polls.length > 0)
      ? meeting.polls
      : (meeting.poll ? [meeting.poll] : []);

    if (pollId && pollId !== 'ALL' && pollId !== 'TARGET') {
      const targetPoll = polls.find(pl => pl.id === pollId);
      if (targetPoll) {
        if (targetPoll.vote_counts && typeof targetPoll.vote_counts[place.id] === 'number') {
          return targetPoll.vote_counts[place.id];
        }
        if (targetPoll.voter_names_by_option && Array.isArray(targetPoll.voter_names_by_option[place.id])) {
          return targetPoll.voter_names_by_option[place.id].length;
        }
      }
    }

    // 전체 또는 기본 집계: 고유 투표자 수 또는 votes 수
    const voters = getPlaceVoters(place, meeting);
    if (voters.length > 0) return voters.length;
    if (Array.isArray(place.votes)) return place.votes.length;
    if (typeof place.vote_count === 'number') return place.vote_count;

    let sumVotes = 0;
    polls.forEach(pl => {
      if (pl.vote_counts && typeof pl.vote_counts[place.id] === 'number') {
        sumVotes += pl.vote_counts[place.id];
      }
    });
    return sumVotes;
  }

  function styleConfirmTabBtn(btn, isActive) {
    btn.style.cssText = `
      flex-shrink: 0;
      padding: 7px 14px;
      font-size: 0.83rem;
      font-weight: ${isActive ? '800' : '700'};
      color: ${isActive ? '#4F46E5' : '#64748B'};
      background: ${isActive ? '#FFFFFF' : 'transparent'};
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
      box-shadow: ${isActive ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'};
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    `;
  }

  function updateConfirmPlacesTabsHighlight() {
    if (!confirmPlacesTabs) return;
    confirmPlacesTabs.querySelectorAll('.confirm-places-tab-btn').forEach(btn => {
      const isActive = btn.dataset.tabId === currentConfirmPlacesTab;
      styleConfirmTabBtn(btn, isActive);
    });
  }

  function renderConfirmPlacesTabs() {
    if (!confirmPlacesTabs || !currentMeeting) return;
    confirmPlacesTabs.innerHTML = '';

    const allPlaces = currentMeeting.candidate_places || [];
    const polls = (currentMeeting.polls && Array.isArray(currentMeeting.polls) && currentMeeting.polls.length > 0)
      ? currentMeeting.polls
      : (currentMeeting.poll ? [currentMeeting.poll] : []);

    // 1. '전체' 탭
    const allTabBtn = document.createElement('button');
    allTabBtn.type = 'button';
    allTabBtn.className = 'confirm-places-tab-btn';
    allTabBtn.dataset.tabId = 'ALL';
    allTabBtn.innerHTML = `🗺️ 전체 <span style="font-size: 0.72rem; opacity: 0.85; margin-left: 2px;">(${allPlaces.length})</span>`;
    styleConfirmTabBtn(allTabBtn, currentConfirmPlacesTab === 'ALL');
    allTabBtn.addEventListener('click', () => {
      currentConfirmPlacesTab = 'ALL';
      updateConfirmPlacesTabsHighlight();
      renderConfirmPlacesCheckList();
    });
    confirmPlacesTabs.appendChild(allTabBtn);

    // 2. 투표별 세부 탭 (생성된 투표들 각각 탭으로 분리)
    if (polls.length > 0) {
      polls.forEach((pl, idx) => {
        const pCandidates = allPlaces.filter(p => {
          if (Array.isArray(pl.candidate_ids) && pl.candidate_ids.length > 0) {
            return pl.candidate_ids.includes(p.id);
          }
          return true;
        });

        const pollTabBtn = document.createElement('button');
        pollTabBtn.type = 'button';
        pollTabBtn.className = 'confirm-places-tab-btn';
        pollTabBtn.dataset.tabId = pl.id;
        const pollTitle = pl.title ? pl.title.trim() : `투표 ${idx + 1}`;
        pollTabBtn.innerHTML = `🗳️ ${escapeHtml(pollTitle)} <span style="font-size: 0.72rem; opacity: 0.85; margin-left: 2px;">(${pCandidates.length})</span>`;
        styleConfirmTabBtn(pollTabBtn, currentConfirmPlacesTab === pl.id);
        pollTabBtn.addEventListener('click', () => {
          currentConfirmPlacesTab = pl.id;
          updateConfirmPlacesTabsHighlight();
          renderConfirmPlacesCheckList();
        });
        confirmPlacesTabs.appendChild(pollTabBtn);
      });
    } else {
      // 등록된 투표가 없는 경우 기본 투표 대상 탭
      const targetPlaces = allPlaces.filter(p => isPlaceVotingTarget(p, currentMeeting));
      const targetTabBtn = document.createElement('button');
      targetTabBtn.type = 'button';
      targetTabBtn.className = 'confirm-places-tab-btn';
      targetTabBtn.dataset.tabId = 'TARGET';
      targetTabBtn.innerHTML = `🗳️ 투표 대상 <span style="font-size: 0.72rem; opacity: 0.85; margin-left: 2px;">(${targetPlaces.length})</span>`;
      styleConfirmTabBtn(targetTabBtn, currentConfirmPlacesTab === 'TARGET');
      targetTabBtn.addEventListener('click', () => {
        currentConfirmPlacesTab = 'TARGET';
        updateConfirmPlacesTabsHighlight();
        renderConfirmPlacesCheckList();
      });
      confirmPlacesTabs.appendChild(targetTabBtn);
    }
  }

  function openConfirmPlacesModal() {
    if (!currentMeeting || !Array.isArray(currentMeeting.candidate_places) || currentMeeting.candidate_places.length === 0) {
      showToast('등록된 후보 장소가 없습니다. 먼저 장소를 추가해 주세요.');
      return;
    }

    if (!confirmPlacesModal || !confirmPlacesCheckList) return;

    selectedConfirmPlaceIds = new Set(getConfirmedPlaceIds(currentMeeting));

    const polls = (currentMeeting.polls && Array.isArray(currentMeeting.polls) && currentMeeting.polls.length > 0)
      ? currentMeeting.polls
      : (currentMeeting.poll ? [currentMeeting.poll] : []);

    if (polls.length > 0) {
      const matched = activePollId && polls.find(pl => pl.id === activePollId);
      currentConfirmPlacesTab = matched ? matched.id : polls[0].id;
    } else {
      currentConfirmPlacesTab = 'ALL';
    }

    renderConfirmPlacesTabs();
    renderConfirmPlacesCheckList();
    confirmPlacesModal.style.display = 'flex';
  }

  function closeConfirmPlacesModal() {
    if (confirmPlacesModal) {
      confirmPlacesModal.style.display = 'none';
    }
  }

  function renderConfirmPlacesCheckList() {
    if (!confirmPlacesCheckList || !currentMeeting) return;
    confirmPlacesCheckList.innerHTML = '';

    const allPlaces = currentMeeting.candidate_places || [];
    const polls = (currentMeeting.polls && Array.isArray(currentMeeting.polls) && currentMeeting.polls.length > 0)
      ? currentMeeting.polls
      : (currentMeeting.poll ? [currentMeeting.poll] : []);

    let displayPlaces = allPlaces;
    let currentPollTitle = '';

    if (currentConfirmPlacesTab === 'ALL') {
      displayPlaces = allPlaces;
    } else if (currentConfirmPlacesTab === 'TARGET') {
      displayPlaces = allPlaces.filter(p => isPlaceVotingTarget(p, currentMeeting));
    } else {
      const targetPoll = polls.find(pl => pl.id === currentConfirmPlacesTab);
      if (targetPoll) {
        currentPollTitle = targetPoll.title || '선택한 투표';
        if (Array.isArray(targetPoll.candidate_ids) && targetPoll.candidate_ids.length > 0) {
          displayPlaces = allPlaces.filter(p => targetPoll.candidate_ids.includes(p.id));
        } else {
          displayPlaces = allPlaces;
        }
      }
    }

    if (displayPlaces.length === 0) {
      confirmPlacesCheckList.innerHTML = `
        <div style="text-align: center; padding: 32px 12px; color: #64748B; font-size: 0.85rem; background: #F8FAFC; border-radius: 10px; border: 1px dashed #CBD5E1; line-height: 1.5;">
          🗳️ ${currentPollTitle ? `<strong>[${escapeHtml(currentPollTitle)}]</strong> 에 등록된 후보 장소가 없습니다.` : '해당 탭에 표시할 장소가 없습니다.'}<br>
          <span style="font-size: 0.78rem; color: #94A3B8; margin-top: 4px; display: inline-block;">상단의 <strong>[전체]</strong> 탭에서 모든 장소를 확인하실 수 있습니다.</span>
        </div>
      `;
      updateConfirmPlacesModalStats();
      return;
    }

    displayPlaces.forEach((p) => {
      const isChecked = selectedConfirmPlaceIds.has(p.id);
      const theme = getCategoryTheme(p.category);
      const voteCount = getPlaceVoteCountForConfirm(p, currentMeeting, currentConfirmPlacesTab);
      const isTarget = isPlaceVotingTarget(p, currentMeeting);

      const item = document.createElement('label');
      item.className = 'confirm-place-check-item';
      item.style.cssText = `
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        background: ${isChecked ? '#FEF3C7' : '#FFFFFF'};
        border: 1.5px solid ${isChecked ? '#F59E0B' : '#E2E8F0'};
        border-radius: 12px;
        cursor: pointer;
        transition: all 0.15s ease;
        user-select: none;
      `;

      item.innerHTML = `
        <input type="checkbox" class="confirm-place-checkbox" data-place-id="${p.id}" ${isChecked ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: #F59E0B; cursor: pointer; flex-shrink: 0;">
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <span class="cat-badge" style="background-color: ${theme.bg}; color: ${theme.text}; border: 1px solid ${theme.border}; font-size: 0.72rem; padding: 1px 7px; border-radius: 10px; flex-shrink: 0;">
              ${escapeHtml(p.category || '기타')}
            </span>
            <span style="font-weight: 700; font-size: 0.93rem; color: #1E293B; word-break: break-all;">${escapeHtml(p.place_name)}</span>
          </div>
          ${p.memo ? `<div style="font-size: 0.76rem; color: #64748B; margin-top: 4px; line-height: 1.35; word-break: break-all;">📝 ${escapeHtml(p.memo)}</div>` : ''}
        </div>
        <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; margin-left: auto; white-space: nowrap;">
          <span style="font-size: 0.75rem; font-weight: 800; color: #4F46E5; background: #EEF2FF; padding: 3px 8px; border-radius: 8px; border: 1px solid #E0E7FF;">
            👍 ${voteCount}표
          </span>
          <span class="confirm-step-badge" data-place-id="${p.id}" style="font-size: 0.72rem; font-weight: 800; color: #B45309; background: #FDE68A; padding: 3px 8px; border-radius: 8px; border: 1px solid #FCD34D; ${isChecked ? 'display: inline-block;' : 'display: none;'}">
            👑 확정 대상
          </span>
        </div>
      `;

      confirmPlacesCheckList.appendChild(item);
    });

    updateConfirmPlacesModalStats();

    // 체크박스 변경 이벤트 바인딩 (Set과 동기화하여 탭 이동 시에도 선택 유지)
    confirmPlacesCheckList.querySelectorAll('.confirm-place-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        const placeId = cb.dataset.placeId;
        const parent = cb.closest('.confirm-place-check-item');
        const badge = parent ? parent.querySelector('.confirm-step-badge') : null;

        if (cb.checked) {
          selectedConfirmPlaceIds.add(placeId);
          if (parent) {
            parent.style.background = '#FEF3C7';
            parent.style.borderColor = '#F59E0B';
          }
          if (badge) badge.style.display = 'inline-block';
        } else {
          selectedConfirmPlaceIds.delete(placeId);
          if (parent) {
            parent.style.background = '#FFFFFF';
            parent.style.borderColor = '#E2E8F0';
          }
          if (badge) badge.style.display = 'none';
        }
        updateConfirmPlacesModalStats();
      });
    });
  }

  function updateConfirmPlacesModalStats() {
    if (!confirmPlacesCheckList) return;
    const count = selectedConfirmPlaceIds.size;

    if (confirmPlacesModalSubmitBtn) {
      if (count === 0) {
        confirmPlacesModalSubmitBtn.textContent = '선택한 장소 확정하기';
      } else {
        confirmPlacesModalSubmitBtn.textContent = `👑 선택한 장소 확정하기 (${count}곳)`;
      }
    }

    // 체크된 순서에 따라 차수 텍스트 동적 부여
    const checkedBoxes = Array.from(confirmPlacesCheckList.querySelectorAll('.confirm-place-checkbox')).filter(cb => cb.checked);
    checkedBoxes.forEach((cb, idx) => {
      const parent = cb.closest('.confirm-place-check-item');
      const badge = parent ? parent.querySelector('.confirm-step-badge') : null;
      if (badge) {
        badge.textContent = count > 1 ? `👑 ${idx + 1}차 확정` : '👑 확정 대상';
      }
    });
  }

  async function submitConfirmPlaces() {
    if (!confirmPlacesCheckList) return;
    const checkedIds = Array.from(selectedConfirmPlaceIds);
    const prevConfirmedIds = Array.from(getConfirmedPlaceIds(currentMeeting));

    if (checkedIds.length === 0) {
      if (prevConfirmedIds.length > 0) {
        if (!confirm('선택된 장소가 없습니다. 모든 장소의 확정을 취소하고 미확정 상태로 변경하시겠습니까?')) {
          return;
        }
        try {
          const token = hostToken || (currentMeeting && currentMeeting.host_token) || localStorage.getItem('host_token_' + MEETING_ID) || 'demo-host-token-2026';
          const res = await fetch(`/api/meetings/${MEETING_ID}/unconfirm`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Host-Token': token
            },
            body: JSON.stringify({ host_token: token })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            showToast('모든 장소의 확정이 취소되었습니다.');
            closeConfirmPlacesModal();
            loadMeetingData();
          } else {
            showToast(data.message || '확정 취소에 실패했습니다.');
          }
        } catch (e) {
          showToast('처리 중 오류가 발생했습니다.');
        }
        return;
      }

      showToast('확정할 후보 장소를 최소 1곳 이상 체크해 주세요.');
      return;
    }

    const places = currentMeeting.candidate_places || [];
    const schedulePayload = checkedIds.map((pId, idx) => {
      const p = places.find(x => x.id === pId);
      return {
        round_title: `${idx + 1}차`,
        place_id: pId,
        place_name: p ? p.place_name : '',
        category: p ? (p.category || '🍽️ 식사') : '🍽️ 식사',
        memo: p ? (p.memo || '') : ''
      };
    });

    try {
      if (confirmPlacesModalSubmitBtn) {
        confirmPlacesModalSubmitBtn.disabled = true;
        confirmPlacesModalSubmitBtn.textContent = '확정 처리 중...';
      }

      const token = hostToken || (currentMeeting && currentMeeting.host_token) || localStorage.getItem('host_token_' + MEETING_ID) || 'demo-host-token-2026';
      const res = await fetch(`/api/meetings/${MEETING_ID}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': token
        },
        body: JSON.stringify({
          host_token: token,
          schedule: schedulePayload,
          place_id: checkedIds[0]
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`🎉 ${checkedIds.length}곳의 장소가 최종 확정되었습니다!`);
        closeConfirmPlacesModal();
        loadMeetingData();
      } else {
        showToast(data.message || '장소 확정에 실패했습니다.');
      }
    } catch (err) {
      console.error('submitConfirmPlaces error:', err);
      showToast('장소 확정 중 네트워크 오류가 발생했습니다.');
    } finally {
      if (confirmPlacesModalSubmitBtn) {
        confirmPlacesModalSubmitBtn.disabled = false;
        updateConfirmPlacesModalStats();
      }
    }
  }

  // 장소 확정 모달 이벤트 바인딩
  if (openConfirmPlacesModalBtn) {
    openConfirmPlacesModalBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openConfirmPlacesModal();
    });
  }

  if (confirmPlacesModalCloseX) {
    confirmPlacesModalCloseX.addEventListener('click', closeConfirmPlacesModal);
  }
  if (confirmPlacesModalCancelBtn) {
    confirmPlacesModalCancelBtn.addEventListener('click', closeConfirmPlacesModal);
  }
  if (confirmPlacesModal) {
    confirmPlacesModal.addEventListener('click', (e) => {
      if (e.target === confirmPlacesModal) {
        closeConfirmPlacesModal();
      }
    });
  }

  if (confirmPlacesModalSubmitBtn) {
    confirmPlacesModalSubmitBtn.addEventListener('click', submitConfirmPlaces);
  }

  // --- 장소 유형 변경 모달 ---
  function openCategoryModal(placeId, currentCategory) {
    editingPlaceId = placeId;
    const targetPlace = (currentMeeting.candidate_places || []).find(p => p.id === placeId);
    modalPlaceName.textContent = targetPlace ? `장소: ${targetPlace.place_name}` : '';
    modalCategorySelect.value = currentCategory || '🍽️ 식사';
    modalCustomCategoryInput.value = '';
    categoryModal.style.display = 'flex';
  }

  modalCloseBtn.addEventListener('click', () => {
    categoryModal.style.display = 'none';
    modalCustomCategoryInput.value = '';
    editingPlaceId = null;
  });

  modalSaveBtn.addEventListener('click', async () => {
    if (!editingPlaceId) return;
    const customCat = modalCustomCategoryInput.value.trim();
    const newCategory = customCat || modalCategorySelect.value;

    if (!newCategory) {
      showToast('유형을 선택하거나 입력해 주세요.');
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/places/${editingPlaceId}/category`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: newCategory })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`유형이 "${newCategory}"(으)로 변경되었습니다!`);
        categoryModal.style.display = 'none';
        modalCustomCategoryInput.value = '';
  loadMeetingData();
      } else {
        showToast(data.message || '유형 변경에 실패했습니다.');
      }
    } catch (err) {
      showToast('유형 변경 중 오류가 발생했습니다.');
    }
  });

  // --- 장소 유형(카테고리) 직접 관리 모달 ---
  function openCategoryManageModal() {
    if (!categoryManageModal) return;
    renderCategoryManageList();
    if (newCategoryInput) newCategoryInput.value = '';
    categoryManageModal.style.display = 'flex';
  }

  function closeCategoryManageModal() {
    if (!categoryManageModal) return;
    categoryManageModal.style.display = 'none';
  }

  function renderCategoryManageList() {
    if (!categoryManageList) return;
    categoryManageList.innerHTML = '';

    const categories = (currentMeeting && currentMeeting.categories) ? currentMeeting.categories : [];
    const places = (currentMeeting && currentMeeting.candidate_places) ? currentMeeting.candidate_places : [];

    const countMap = {};
    places.forEach(p => {
      const cat = p.category || '기타';
      countMap[cat] = (countMap[cat] || 0) + 1;
    });

    if (categories.length === 0) {
      categoryManageList.innerHTML = '<div style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 12px;">등록된 유형이 없습니다.</div>';
      return;
    }

    categories.forEach((cat, idx) => {
      const count = countMap[cat] || 0;
      const itemDiv = document.createElement('div');
      itemDiv.className = 'category-manage-item';

      const currentColor = getCategoryPinColor(cat);

      const infoDiv = document.createElement('div');
      infoDiv.className = 'cat-manage-info';
      infoDiv.style.display = 'flex';
      infoDiv.style.alignItems = 'center';

      // 순서 변경 버튼 그룹 (▲ 위로, ▼ 아래로)
      const reorderGroup = document.createElement('div');
      reorderGroup.className = 'cat-reorder-group';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'cat-order-btn cat-order-up';
      upBtn.title = '위로 이동';
      upBtn.innerHTML = '▲';
      upBtn.disabled = (idx === 0);
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleReorderCategory(idx, -1);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'cat-order-btn cat-order-down';
      downBtn.title = '아래로 이동';
      downBtn.innerHTML = '▼';
      downBtn.disabled = (idx === categories.length - 1);
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleReorderCategory(idx, 1);
      });

      reorderGroup.appendChild(upBtn);
      reorderGroup.appendChild(downBtn);
      infoDiv.appendChild(reorderGroup);

      // 지도 핀 색상 선택 피커 (동그란 스와치 클릭 시 색상표 오픈)
      const colorWrap = document.createElement('label');
      colorWrap.className = 'cat-pin-color-picker-wrap';
      colorWrap.title = `'${cat}' 핀 색상 변경 (클릭)`;
      colorWrap.style.position = 'relative';
      colorWrap.style.display = 'inline-flex';
      colorWrap.style.alignItems = 'center';
      colorWrap.style.justifyContent = 'center';
      colorWrap.style.marginRight = '8px';
      colorWrap.style.cursor = 'pointer';

      const colorInput = document.createElement('input');
      colorInput.type = 'color';
      colorInput.value = currentColor;
      colorInput.style.position = 'absolute';
      colorInput.style.opacity = '0';
      colorInput.style.width = '0';
      colorInput.style.height = '0';
      colorInput.style.pointerEvents = 'none';

      const colorSwatch = document.createElement('span');
      colorSwatch.className = 'cat-color-swatch';
      colorSwatch.style.display = 'inline-block';
      colorSwatch.style.width = '20px';
      colorSwatch.style.height = '20px';
      colorSwatch.style.borderRadius = '50%';
      colorSwatch.style.backgroundColor = currentColor;
      colorSwatch.style.border = '2px solid #FFFFFF';
      colorSwatch.style.boxShadow = '0 0 0 1px #CBD5E1, 0 1px 3px rgba(0,0,0,0.15)';
      colorSwatch.style.transition = 'transform 0.15s ease';

      colorInput.addEventListener('change', async (e) => {
        const newColor = e.target.value;
        colorSwatch.style.backgroundColor = newColor;
        await handleUpdateCategoryColor(cat, newColor);
      });

      colorWrap.appendChild(colorInput);
      colorWrap.appendChild(colorSwatch);

      const nameSpan = document.createElement('div');
      nameSpan.innerHTML = `<span>${escapeHtml(cat)}</span> <span class="cat-manage-count">(${count}개 장소)</span>`;

      infoDiv.appendChild(colorWrap);
      infoDiv.appendChild(nameSpan);

      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'cat-manage-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-outline btn-sm';
      editBtn.style.padding = '4px 8px';
      editBtn.style.fontSize = '0.75rem';
      editBtn.innerHTML = '✏️ 수정';
      editBtn.addEventListener('click', () => {
        showInlineCategoryEditor(itemDiv, cat);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-outline btn-sm';
      delBtn.style.padding = '4px 8px';
      delBtn.style.fontSize = '0.75rem';
      delBtn.style.color = '#EF4444';
      delBtn.style.borderColor = '#FCA5A5';
      delBtn.innerHTML = '🗑️';
      delBtn.addEventListener('click', () => {
        handleDeleteCategory(cat, count);
      });

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(delBtn);

      itemDiv.appendChild(infoDiv);
      itemDiv.appendChild(actionsDiv);
      categoryManageList.appendChild(itemDiv);
    });
  }

  async function handleReorderCategory(idx, direction) {
    if (!currentMeeting || !currentMeeting.categories) return;
    const cats = [...currentMeeting.categories];
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= cats.length) return;

    // Swap
    const temp = cats[idx];
    cats[idx] = cats[targetIdx];
    cats[targetIdx] = temp;

    // Optimistic UI update
    currentMeeting.categories = cats;
    renderCategoryManageList();
    populateCategories(cats);
    populateMapCategoryFilter(cats, currentMeeting.candidate_places || []);
    renderCategoryTabs(cats, currentMeeting.candidate_places || []);
    renderFilteredPlaces();

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/categories/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: cats })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        currentMeeting.categories = data.categories;
        showToast('유형 순서가 변경되었습니다.');
      } else {
        showToast(data.message || '유형 순서 변경에 실패했습니다.');
        await loadMeetingData();
        renderCategoryManageList();
      }
    } catch (err) {
      console.error('Failed to reorder categories:', err);
      showToast('네트워크 오류가 발생했습니다.');
      await loadMeetingData();
      renderCategoryManageList();
    }
  }

  async function handleUpdateCategoryColor(categoryName, newColor) {
    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/category-color`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: categoryName, color: newColor })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (!currentMeeting.category_colors) {
          currentMeeting.category_colors = {};
        }
        currentMeeting.category_colors[categoryName] = newColor;
        showToast(`'${categoryName}' 핀 색상이 변경되었습니다.`);
        if (currentMeeting) {
          updateMapMarkers(currentMeeting.candidate_places, currentMeeting.confirmed_place, activeCategory);
        }
        renderFilteredPlaces();
        populateCategories(currentMeeting.categories || []);
      } else {
        showToast(data.message || '핀 색상 변경에 실패했습니다.');
      }
    } catch (err) {
      showToast('핀 색상 변경 중 오류가 발생했습니다.');
    }
  }

  function showInlineCategoryEditor(containerItem, oldCat) {
    containerItem.innerHTML = '';
    containerItem.style.gap = '6px';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'input-text';
    input.value = oldCat;
    input.maxLength = 20;
    input.style.padding = '6px 8px';
    input.style.fontSize = '0.85rem';
    input.style.flex = '1';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary btn-sm';
    saveBtn.style.padding = '4px 8px';
    saveBtn.style.fontSize = '0.78rem';
    saveBtn.textContent = '저장';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-secondary btn-sm';
    cancelBtn.style.padding = '4px 8px';
    cancelBtn.style.fontSize = '0.78rem';
    cancelBtn.textContent = '취소';

    cancelBtn.addEventListener('click', () => {
      renderCategoryManageList();
    });

    const executeSave = async () => {
      const newCat = input.value.trim();
      if (!newCat) {
        showToast('유형 이름을 입력해 주세요.');
        input.focus();
        return;
      }
      if (newCat === oldCat) {
        renderCategoryManageList();
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = '저장 중...';

      try {
        const res = await fetch(`/api/meetings/${MEETING_ID}/categories`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            old_category: oldCat,
            new_category: newCat
          })
        });

        const data = await res.json();
        if (res.ok && data.success) {
          if (activeCategory === oldCat) {
            activeCategory = newCat;
          }
          showToast(`"${oldCat}" 유형이 "${newCat}"(으)로 변경되었습니다!`);
          await loadMeetingData();
          renderCategoryManageList();
        } else {
          showToast(data.message || '유형 변경에 실패했습니다.');
          saveBtn.disabled = false;
          saveBtn.textContent = '저장';
        }
      } catch (err) {
        showToast('유형 변경 중 오류가 발생했습니다.');
        saveBtn.disabled = false;
        saveBtn.textContent = '저장';
      }
    };

    saveBtn.addEventListener('click', executeSave);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        executeSave();
      } else if (e.key === 'Escape') {
        renderCategoryManageList();
      }
    });

    containerItem.appendChild(input);
    containerItem.appendChild(saveBtn);
    containerItem.appendChild(cancelBtn);
    input.focus();
    input.select();
  }

  async function handleDeleteCategory(categoryName, count) {
    if (!currentMeeting || !currentMeeting.categories) return;

    if (currentMeeting.categories.length <= 1) {
      showToast('최소 1개 이상의 유형이 유지되어야 합니다.');
      return;
    }

    const confirmMsg = count > 0 
      ? `'${categoryName}' 유형을 삭제하시겠습니까?\n\n※ 해당 유형의 장소 ${count}개는 '기타' 유형으로 자동 변경됩니다.`
      : `'${categoryName}' 유형을 삭제하시겠습니까?`;

    if (!confirm(confirmMsg)) {
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/categories`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: categoryName })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (activeCategory === categoryName) {
          activeCategory = 'ALL';
        }
        showToast(data.message || `"${categoryName}" 유형이 삭제되었습니다.`);
        await loadMeetingData();
        renderCategoryManageList();
      } else {
        showToast(data.message || '유형 삭제에 실패했습니다.');
      }
    } catch (err) {
      showToast('유형 삭제 중 오류가 발생했습니다.');
    }
  }

  async function handleAddNewCategory() {
    if (!newCategoryInput) return;
    const newCat = newCategoryInput.value.trim();
    if (!newCat) {
      showToast('추가할 유형 이름을 입력해 주세요.');
      newCategoryInput.focus();
      return;
    }

    if (currentMeeting && (currentMeeting.categories || []).includes(newCat)) {
      showToast('이미 존재하는 유형 이름입니다.');
      newCategoryInput.focus();
      return;
    }

    const pickedColor = newCategoryColorInput ? newCategoryColorInput.value : '#6366F1';
    addNewCategoryBtn.disabled = true;

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: newCat, color: pickedColor })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`"${newCat}" 유형이 추가되었습니다!`);
        newCategoryInput.value = '';
        await loadMeetingData();
        renderCategoryManageList();
      } else {
        showToast(data.message || '유형 추가에 실패했습니다.');
      }
    } catch (err) {
      showToast('유형 추가 중 오류가 발생했습니다.');
    } finally {
      addNewCategoryBtn.disabled = false;
    }
  }

  if (manageCategoriesBtn) {
    manageCategoriesBtn.addEventListener('click', openCategoryManageModal);
  }
  if (manageCategoriesFromFormBtn) {
    manageCategoriesFromFormBtn.addEventListener('click', openCategoryManageModal);
  }
  if (catManageCloseIconBtn) {
    catManageCloseIconBtn.addEventListener('click', closeCategoryManageModal);
  }
  if (catManageDoneBtn) {
    catManageDoneBtn.addEventListener('click', closeCategoryManageModal);
  }
  if (categoryManageModal) {
    categoryManageModal.addEventListener('click', (e) => {
      if (e.target === categoryManageModal) {
        closeCategoryManageModal();
      }
    });
  }
  if (addNewCategoryBtn) {
    addNewCategoryBtn.addEventListener('click', handleAddNewCategory);
  }
  if (newCategoryInput) {
    newCategoryInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddNewCategory();
      }
    });
  }

  // --- 모임 제목 및 이모지 편집 ---
  function openTitleEditModal() {
    if (!titleEditModal || !editMeetingTitleInput) return;
    const name = currentMeeting ? (currentMeeting.meeting_name || '') : '';
    editMeetingTitleInput.value = name.replace(EMOJI_PREFIX_REGEX, '').trim();
    titleEditModal.style.display = 'flex';
    editMeetingTitleInput.focus();
  }

  function closeTitleEditModal() {
    if (!titleEditModal) return;
    titleEditModal.style.display = 'none';
  }

  function applyEmojiToEditTitle(emoji) {
    if (!editMeetingTitleInput) return;
    let text = editMeetingTitleInput.value.trim();
    if (!text) {
      editMeetingTitleInput.value = `${emoji} `;
    } else if (EMOJI_PREFIX_REGEX.test(text)) {
      editMeetingTitleInput.value = text.replace(EMOJI_PREFIX_REGEX, `${emoji} `);
    } else {
      editMeetingTitleInput.value = `${emoji} ${text}`;
    }
    editMeetingTitleInput.focus();
  }

  async function handleSaveMeetingTitle() {
    if (!editMeetingTitleInput) return;
    const rawTitle = editMeetingTitleInput.value.trim();
    const newTitle = rawTitle.replace(EMOJI_PREFIX_REGEX, '').trim();
    if (!newTitle) {
      showToast('모임 이름을 입력해 주세요.');
      editMeetingTitleInput.focus();
      return;
    }

    if (titleEditSaveBtn) {
      titleEditSaveBtn.disabled = true;
      titleEditSaveBtn.textContent = '저장 중...';
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/title`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meeting_name: newTitle })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (currentMeeting) {
          currentMeeting.meeting_name = newTitle;
        }
        updateMeetingTitleDisplay(newTitle);
        showToast('모임 이름이 수정되었습니다!');
        closeTitleEditModal();
      } else {
        showToast(data.message || '모임 이름 수정에 실패했습니다.');
      }
    } catch (err) {
      showToast('모임 이름 수정 중 오류가 발생했습니다.');
    } finally {
      if (titleEditSaveBtn) {
        titleEditSaveBtn.disabled = false;
        titleEditSaveBtn.textContent = '저장하기';
      }
    }
  }

  async function syncHostNickname(name) {
    try {
      await fetch(`/api/meetings/${MEETING_ID}/host-nickname`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ host_name: name })
      });
      if (currentMeeting) currentMeeting.host_name = name;
    } catch (_) {}
  }

  function handleHostNicknameChange() {
    openGuestNicknameModal(null, 'host');
  }

  function formatKoreanDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    const dt = new Date(y, m - 1, d);
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    const dayName = dayNames[dt.getDay()];
    return `${m}/${d}(${dayName})`;
  }

  function formatKoreanTime(timeStr) {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    if (parts.length < 2) return timeStr;
    const hh = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10);
    const period = hh < 12 ? '오전' : '오후';
    const displayHour = hh % 12 === 0 ? 12 : hh % 12;
    const minStr = mm > 0 ? ` ${mm}분` : '';
    return `${period} ${displayHour}시${minStr}`;
  }

  function formatKoreanDateTime(dateStr, timeStr) {
    const d = formatKoreanDate(dateStr);
    const t = formatKoreanTime(timeStr);
    if (d && t) return `${d} ${t}`;
    if (d) return d;
    if (t) return t;
    return '';
  }

  function syncDateTimePickersToInput() {
    if (!editMeetingTimeInput) return;
    const d = editMeetingDatePicker ? editMeetingDatePicker.value : '';
    const t = editMeetingTimePicker ? editMeetingTimePicker.value : '';
    if (d) {
      editMeetingTimeInput.value = formatKoreanDateTime(d, t);
    }
  }

  function openTimeEditModal() {
    if (!timeEditModal || !editMeetingTimeInput) return;
    const currentTimeStr = currentMeeting ? (currentMeeting.meeting_time || '') : '';
    editMeetingTimeInput.value = currentTimeStr;

    if (editMeetingDatePicker && editMeetingTimePicker) {
      editMeetingDatePicker.value = '';
      editMeetingTimePicker.value = '';

      if (currentTimeStr) {
        const isoMatch = currentTimeStr.match(/(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) {
          editMeetingDatePicker.value = isoMatch[0];
        } else {
          const mdMatch = currentTimeStr.match(/(\d{1,2})\/(\d{1,2})/);
          if (mdMatch) {
            const currentYear = new Date().getFullYear();
            const m = String(mdMatch[1]).padStart(2, '0');
            const d = String(mdMatch[2]).padStart(2, '0');
            editMeetingDatePicker.value = `${currentYear}-${m}-${d}`;
          }
        }

        const time24Match = currentTimeStr.match(/(\d{1,2}):(\d{2})/);
        if (time24Match) {
          const hh = String(time24Match[1]).padStart(2, '0');
          editMeetingTimePicker.value = `${hh}:${time24Match[2]}`;
        } else {
          const korTimeMatch = currentTimeStr.match(/(오전|오후)\s*(\d{1,2})시(?:\s*(\d{1,2})분)?/);
          if (korTimeMatch) {
            const period = korTimeMatch[1];
            let hh = parseInt(korTimeMatch[2], 10);
            const mm = korTimeMatch[3] ? String(korTimeMatch[3]).padStart(2, '0') : '00';
            if (period === '오후' && hh < 12) hh += 12;
            if (period === '오전' && hh === 12) hh = 0;
            editMeetingTimePicker.value = `${String(hh).padStart(2, '0')}:${mm}`;
          }
        }
      }
    }

    timeEditModal.style.display = 'flex';
    editMeetingTimeInput.focus();
  }

  function closeTimeEditModal() {
    if (timeEditModal) timeEditModal.style.display = 'none';
  }

  async function handleSaveMeetingTime(clear = false) {
    if (!editMeetingTimeInput) return;
    if (clear) {
      if (editMeetingDatePicker) editMeetingDatePicker.value = '';
      if (editMeetingTimePicker) editMeetingTimePicker.value = '';
    }
    const newTime = clear ? '' : editMeetingTimeInput.value.trim();

    if (timeEditSaveBtn) {
      timeEditSaveBtn.disabled = true;
      timeEditSaveBtn.textContent = '저장 중...';
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/time`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meeting_time: newTime })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (currentMeeting) {
          currentMeeting.meeting_time = newTime;
        }
        const meetingTimeSub = document.getElementById('meetingTimeSub');
        if (meetingTimeSub) {
          meetingTimeSub.textContent = newTime ? `📅 일시: ${newTime}` : '📅 일시: 미정';
        }
        showToast(newTime ? '모임 일시가 수정되었습니다!' : '모임 일시가 미정으로 변경되었습니다.');
        closeTimeEditModal();
        if (typeof renderUI === 'function' && currentMeeting) {
          renderUI(currentMeeting);
        }
      } else {
        showToast(data.message || '모임 일시 수정에 실패했습니다.');
      }
    } catch (err) {
      showToast('모임 일시 수정 중 오류가 발생했습니다.');
    } finally {
      if (timeEditSaveBtn) {
        timeEditSaveBtn.disabled = false;
        timeEditSaveBtn.textContent = '저장하기';
      }
    }
  }

  // 모임 일시 변경 모달에서 [모임 조율 기능] 선택 시 처리
  async function handleSelectSchedulePoll() {
    if (!currentMeeting) return;

    if (timeEditSchedulePollBtn) {
      timeEditSchedulePollBtn.disabled = true;
      timeEditSchedulePollBtn.textContent = '전환 중...';
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/time`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_date_poll: true })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        currentMeeting.is_date_poll = true;
        currentMeeting.meeting_time = '일정 조율 중';
        if (data.date_poll) {
          currentMeeting.date_poll = data.date_poll;
        }

        const meetingTimeSub = document.getElementById('meetingTimeSub');
        if (meetingTimeSub) {
          meetingTimeSub.textContent = '📅 일시: 일정 조율 중';
        }

        // 전체 UI 렌더링 (일정 조율 탭 버튼 및 화살표 표시)
        if (typeof renderUI === 'function') {
          renderUI(currentMeeting);
        } else {
          if (tabBtnSchedule) tabBtnSchedule.style.display = 'flex';
          if (tabScheduleFlowArrow) tabScheduleFlowArrow.style.display = 'flex';
        }

        closeTimeEditModal();
        showToast('🗳️ 모임 조율 기능이 선택되었습니다! 일정 투표 탭으로 이동합니다.');

        // 일정 조율 탭으로 화면 전환 및 최상단 스크롤 이동
        switchViewMode('schedule');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        await loadDatePollData();
      } else {
        showToast(data.message || '모임 조율 기능 활성화에 실패했습니다.');
      }
    } catch (err) {
      console.error(err);
      showToast('모임 조율 기능 활성화 중 오류가 발생했습니다.');
    } finally {
      if (timeEditSchedulePollBtn) {
        timeEditSchedulePollBtn.disabled = false;
        timeEditSchedulePollBtn.textContent = '🗳️ 모임 조율 기능';
      }
    }
  }

  // 상단 바에서 이모티콘 즉시 선택
  async function selectInMeetingEmoji(emoji, label) {
    if (!currentMeeting) return;
    const currentName = (currentMeeting.meeting_name || '').trim();
    const emojiMatch = currentName.match(EMOJI_PREFIX_REGEX);
    const currentEmoji = emojiMatch ? emojiMatch[0].trim() : '';
    const plainName = emojiMatch ? currentName.replace(EMOJI_PREFIX_REGEX, '').trim() : currentName;

    let newName;
    if (currentEmoji === emoji) {
      // 같은 이모지를 다시 누르면 기본으로 토글
      newName = plainName || 'AllMeet';
    } else {
      newName = `${emoji} ${plainName || 'AllMeet'}`;
    }

    // 화면 즉시 반영 (낙관적 업데이트)
    currentMeeting.meeting_name = newName;
    updateMeetingTitleDisplay(newName);

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/title`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meeting_name: newName })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (currentEmoji === emoji) {
          showToast('모임 이모티콘이 초기화(기본 📍)되었습니다.');
        } else {
          showToast(`모임 이모티콘이 '${emoji} ${label || ''}'(으)로 변경되었습니다!`);
        }
      } else {
        currentMeeting.meeting_name = currentName;
        updateMeetingTitleDisplay(currentName);
        showToast(data.message || '이모티콘 변경에 실패했습니다.');
      }
    } catch (err) {
      currentMeeting.meeting_name = currentName;
      updateMeetingTitleDisplay(currentName);
      showToast('이모티콘 변경 중 오류가 발생했습니다.');
    }
  }

  // 상단 바 이모티콘 지우기
  async function clearInMeetingEmoji() {
    if (!currentMeeting) return;
    const currentName = (currentMeeting.meeting_name || '').trim();
    const plainName = currentName.replace(EMOJI_PREFIX_REGEX, '').trim() || 'AllMeet';
    currentMeeting.meeting_name = plainName;
    updateMeetingTitleDisplay(plainName);

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/title`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meeting_name: plainName })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('이모티콘이 기본 📍 상태로 변경되었습니다.');
      }
    } catch (err) {
      // ignore
    }
  }

  // 상단 인룸 이모티콘 칩 이벤트 리스너
  if (inMeetingEmojiChips && inMeetingEmojiChips.length > 0) {
    inMeetingEmojiChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const emoji = chip.getAttribute('data-emoji');
        const label = chip.textContent.replace(emoji, '').trim();
        if (emoji) {
          selectInMeetingEmoji(emoji, label);
        }
      });
    });
  }

  if (inMeetingClearEmojiBtn) {
    inMeetingClearEmojiBtn.addEventListener('click', clearInMeetingEmoji);
  }

  if (toggleInMeetingEmojiBtn && inMeetingEmojiChipsContainer) {
    toggleInMeetingEmojiBtn.addEventListener('click', () => {
      const isHidden = inMeetingEmojiChipsContainer.style.display === 'none';
      inMeetingEmojiChipsContainer.style.display = isHidden ? 'flex' : 'none';
      toggleInMeetingEmojiBtn.textContent = isHidden ? '접기 ▲' : '펼치기 ▼';
    });
  }

  // 상단 모임 이름 바로 하단 이모지 바 & 팔레트 토글
  const toggleMeetingEmojiMoreBtn = document.getElementById('toggleMeetingEmojiMoreBtn');
  const meetingExpandedEmojiPalette = document.getElementById('meetingExpandedEmojiPalette');
  if (toggleMeetingEmojiMoreBtn && meetingExpandedEmojiPalette) {
    toggleMeetingEmojiMoreBtn.addEventListener('click', () => {
      const isHidden = meetingExpandedEmojiPalette.style.display === 'none';
      meetingExpandedEmojiPalette.style.display = isHidden ? 'flex' : 'none';
      toggleMeetingEmojiMoreBtn.textContent = isHidden ? '✕ 이모지 닫기' : '✨ 이모지 더보기';
    });
  }

  // 상단 모임 이모티콘 칩 클릭 시 즉시 모임 이름 이모티콘 반영
  const meetingSectionEmojiChips = document.querySelectorAll('#meetingEmojiSection .title-emoji-chip');
  if (meetingSectionEmojiChips && meetingSectionEmojiChips.length > 0) {
    meetingSectionEmojiChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const emoji = chip.getAttribute('data-emoji');
        const label = chip.textContent.replace(emoji, '').trim();
        if (emoji) {
          selectInMeetingEmoji(emoji, label);
        }
      });
    });
  }

  if (openFullTitleEditBtn) {
    openFullTitleEditBtn.addEventListener('click', openTitleEditModal);
  }

  if (headerEmojiBadge) {
    headerEmojiBadge.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTitleEditModal();
    });
  }

  if (meetingTitle) {
    meetingTitle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTitleEditModal();
    });
  }

  if (openTitleEditBtn) {
    openTitleEditBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTitleEditModal();
    });
  }
  if (titleEditCloseIconBtn) {
    titleEditCloseIconBtn.addEventListener('click', closeTitleEditModal);
  }
  if (titleEditCancelBtn) {
    titleEditCancelBtn.addEventListener('click', closeTitleEditModal);
  }
  if (titleEditModal) {
    titleEditModal.addEventListener('click', (e) => {
      if (e.target === titleEditModal) {
        closeTitleEditModal();
      }
    });
  }
  if (titleEditSaveBtn) {
    titleEditSaveBtn.addEventListener('click', handleSaveMeetingTitle);
  }
  if (editMeetingTitleInput) {
    editMeetingTitleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSaveMeetingTitle();
      } else if (e.key === 'Escape') {
        closeTitleEditModal();
      }
    });
  }

  if (openTimeEditBtn) {
    openTimeEditBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTimeEditModal();
    });
  }
  const meetingTimeWrap = document.getElementById('meetingTimeWrap');
  if (meetingTimeWrap) {
    meetingTimeWrap.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTimeEditModal();
    });
  }
  if (meetingTimeSub) {
    meetingTimeSub.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTimeEditModal();
    });
  }
  if (timeEditCloseIconBtn) {
    timeEditCloseIconBtn.addEventListener('click', closeTimeEditModal);
  }
  if (timeEditCancelBtn) {
    timeEditCancelBtn.addEventListener('click', closeTimeEditModal);
  }
  if (timeEditModal) {
    timeEditModal.addEventListener('click', (e) => {
      if (e.target === timeEditModal) {
        closeTimeEditModal();
      }
    });
  }
  if (timeEditSaveBtn) {
    timeEditSaveBtn.addEventListener('click', () => handleSaveMeetingTime(false));
  }
  if (timeEditClearBtn) {
    timeEditClearBtn.addEventListener('click', () => handleSaveMeetingTime(true));
  }
  if (timeEditSchedulePollBtn) {
    timeEditSchedulePollBtn.addEventListener('click', handleSelectSchedulePoll);
  }
  if (editMeetingTimeInput) {
    editMeetingTimeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSaveMeetingTime(false);
      } else if (e.key === 'Escape') {
        closeTimeEditModal();
      }
    });
  }

  if (editMeetingDatePicker) {
    editMeetingDatePicker.addEventListener('change', syncDateTimePickersToInput);
    editMeetingDatePicker.addEventListener('input', syncDateTimePickersToInput);
  }
  if (editMeetingTimePicker) {
    editMeetingTimePicker.addEventListener('change', syncDateTimePickersToInput);
    editMeetingTimePicker.addEventListener('input', syncDateTimePickersToInput);
  }
  if (timePresetBtns && timePresetBtns.length > 0) {
    timePresetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.getAttribute('data-preset');
        const now = new Date();
        const formatDateIso = (d) => {
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          return `${y}-${m}-${day}`;
        };

        if (preset === 'today-evening') {
          if (editMeetingDatePicker) editMeetingDatePicker.value = formatDateIso(now);
          if (editMeetingTimePicker) editMeetingTimePicker.value = '19:00';
        } else if (preset === 'tomorrow-lunch') {
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          if (editMeetingDatePicker) editMeetingDatePicker.value = formatDateIso(tomorrow);
          if (editMeetingTimePicker) editMeetingTimePicker.value = '12:00';
        } else if (preset === 'sat-evening') {
          const sat = new Date(now);
          const diff = (6 - now.getDay() + 7) % 7 || 7;
          sat.setDate(now.getDate() + diff);
          if (editMeetingDatePicker) editMeetingDatePicker.value = formatDateIso(sat);
          if (editMeetingTimePicker) editMeetingTimePicker.value = '18:00';
        } else if (preset === 'next-fri-evening') {
          const fri = new Date(now);
          const diff = ((5 - now.getDay() + 7) % 7 || 7) + 7;
          fri.setDate(now.getDate() + diff);
          if (editMeetingDatePicker) editMeetingDatePicker.value = formatDateIso(fri);
          if (editMeetingTimePicker) editMeetingTimePicker.value = '19:00';
        }
        syncDateTimePickersToInput();
      });
    });
  }

  if (modalTitleEmojiChips && modalTitleEmojiChips.length > 0) {
    modalTitleEmojiChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const emoji = chip.getAttribute('data-emoji');
        if (emoji) {
          applyEmojiToEditTitle(emoji);
        }
      });
    });
  }

  // 후보 장소 등록 폼 내 '새 유형 직접 추가' 프리셋 칩
  if (customCatPresetChips && customCatPresetChips.length > 0) {
    customCatPresetChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const customCatInput = document.getElementById('customCategoryInput');
        if (customCatInput) {
          customCatInput.value = chip.textContent.trim();
          customCatInput.focus();
        }
      });
    });
  }

  // 카테고리 관리 모달 내 프리셋 칩
  if (catPresetEmojiChips && catPresetEmojiChips.length > 0) {
    catPresetEmojiChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const catText = chip.textContent.trim();
        if (newCategoryInput) {
          newCategoryInput.value = catText;
          newCategoryInput.focus();
        }
        if (newCategoryColorInput) {
          const pinColor = getCategoryPinColor(catText);
          if (pinColor) newCategoryColorInput.value = pinColor;
        }
      });
    });
  }

  // --- 후보 장소 등록 폼 (주소 입력란 제외) ---
  addPlaceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const placeName = placeNameInput.value.trim();
    const category = categorySelect.value;
    const memo = placeMemoInput ? placeMemoInput.value.trim() : '';
    const lat = placeLat.value ? parseFloat(placeLat.value) : null;
    const lng = placeLng.value ? parseFloat(placeLng.value) : null;
    let sourceUrl = placeSourceUrl.value.trim();
    if (!sourceUrl && urlInput && urlInput.value.trim()) {
      const { url } = extractMapInfo(urlInput.value.trim());
      sourceUrl = url || urlInput.value.trim();
    }

    if (!placeName) {
      showToast('장소 이름을 입력해 주세요.');
      placeNameInput.focus();
      return;
    }

    try {
      const res = await fetch(`/api/meetings/${MEETING_ID}/places`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place_name: placeName,
          category: category,
          memo: memo,
          lat: lat,
          lng: lng,
          source_url: sourceUrl
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast('새로운 후보 장소가 등록되었습니다!');
        placeNameInput.value = '';
        if (placeMemoInput) placeMemoInput.value = '';
        urlInput.value = '';
        placeLat.value = '';
        placeLng.value = '';
        placeSourceUrl.value = '';
        urlStatusMsg.style.display = 'none';
        await loadMeetingData();
        switchViewMode('places');
        window.location.hash = 'places';
      } else {
        showToast(data.message || '후보 장소 등록에 실패했습니다.');
      }
    } catch (err) {
      showToast('네트워크 오류가 발생했습니다. 다시 시도해 주세요.');
    }
  });

  // --- 투표 처리 ---
  async function handleVote(targetId, modeOverride) {
    try {
      let voterName = (localStorage.getItem('voter_name') || '').trim();
      if (!voterName) {
        showToast('투표 참여를 위해 참여자 닉네임을 먼저 입력해 주세요.');
        openGuestNicknameModal((savedNick) => {
          if (savedNick) {
            handleVote(targetId, modeOverride);
          }
        });
        return;
      }

      const pollId = activePollId || (currentMeeting && currentMeeting.poll && currentMeeting.poll.id);
      const url = pollId ? `/api/meetings/${MEETING_ID}/polls/${pollId}/vote` : `/api/meetings/${MEETING_ID}/vote`;
      const mode = modeOverride || currentPollMode || 'single';

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place_id: targetId,
          target_id: targetId,
          participant_id: participantId,
          participant_name: voterName,
          mode: mode
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (data.voted) {
          showToast('투표가 반영되었습니다!');
        } else {
          showToast('투표가 취소되었습니다.');
        }
        await loadMeetingData();
      } else {
        showToast(data.message || '투표 처리에 실패했습니다.');
      }
    } catch (err) {
      showToast('투표 처리 중 오류가 발생했습니다.');
    }
  }

  // 모바일/PC 어디서든 접근 가능한 베이스 주소 산출
  function getSharableBaseUrl() {
    return window.location.origin;
  }

  // [REQ-H02] 초대장 공유 문구 생성 헬퍼
  function getFullInviteMessage() {
    const title = currentMeeting ? (currentMeeting.meeting_name || currentMeeting.title || '올밋 모임') : '올밋 모임';
    const pin = (currentMeeting && currentMeeting.password) ? currentMeeting.password : '1234';
    const baseOrigin = getSharableBaseUrl();
    const shareUrl = `${baseOrigin}/m/${MEETING_ID}`;
    const text = `📢 [Allmeet] "${title}" 모임 초대장\n\n우리 모임의 일정과 장소를 함께 정해요!\n아래 링크를 눌러 가고 싶은 후보 장소를 추천하고 투표에 참여해 보세요.\n\n🔗 모임 링크: ${shareUrl}\n🔑 비회원 웹 참여 비밀번호: ${pin}`;
    return { title, pin, shareUrl, text };
  }

  // 모임 링크만 복사
  if (copyShareBtn) {
    copyShareBtn.addEventListener('click', async () => {
      const baseOrigin = getSharableBaseUrl();
      const shareUrl = `${baseOrigin}/m/${MEETING_ID}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('🔗 모임 참여 링크가 복사되었습니다!');
      } catch (err) {
        showToast('링크 복사에 실패했습니다.');
      }
    });
  }

  // 카카오톡 초대 문구 복사 (PIN 포함) 및 카카오톡 친구/채팅방 공유 연동
  if (copyKakaoInviteBtn) {
    copyKakaoInviteBtn.addEventListener('click', () => {
      const { title, pin, shareUrl, text } = getFullInviteMessage();
      
      // 클립보드 복사를 백그라운드에서 비동기 수행 (유저 클릭 제스처가 끊기지 않도록 함)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          showToast('📋 초대 문구가 복사되었습니다! 카카오톡 대화방을 엽니다.');
        }).catch(() => {});
      }

      // 1. 모바일/스마트폰 환경: 시스템 네이티브 공유창 (카톡 친구/단톡방 리스트 즉시 선택)
      const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (navigator.share && isMobile) {
        navigator.share({
          title: `[Allmeet] ${title} 모임 초대장 💌`,
          text: text,
          url: shareUrl
        }).catch(() => {});
        return;
      }

      // 2. 카카오톡 공유 통합 실행
      executeKakaoShare({ title, pin, shareUrl, text });
    });
  }

  // [REQ-H02] 모든 환경(모바일/PC/브라우저/템플릿) 대응 원스톱 카카오톡 공유 통합 엔진
  function executeKakaoShare({ title, pin, shareUrl, text }) {
    // 1. 만약의 경우를 대비해 클립보드에 초대 텍스트 비동기 자동 복사 (팝업 차단 방지를 위해 await 미사용)
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }

    const jsKey = window.KAKAO_JAVASCRIPT_KEY || 'a1ffa2aafb1dd80f46a04354e8209954';
    const templateId = window.KAKAO_TEMPLATE_ID || 1678755;
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    // 2. 카카오 공식 JavaScript SDK (기본 피드 템플릿 우선: 별도 템플릿 등록 불필요!)
    if (window.Kakao) {
      try {
        if (!window.Kakao.isInitialized()) {
          window.Kakao.init(jsKey);
        }
      } catch (initErr) {
        console.warn('Kakao.init warning:', initErr);
      }

      if (window.Kakao.Share && window.Kakao.isInitialized()) {
        // 방법 2-A: 기본 텍스트 템플릿 공유 (외부 이미지 도메인 불필요하여 도메인 에러 차단 및 100% 안정 동작)
        try {
          window.Kakao.Share.sendDefault({
            objectType: 'text',
            text: `📢 [올밋] "${title}" 모임 초대장 💌\n\n약속 장소 조율 및 투표방이 열렸습니다!\n🔑 비회원 웹 참여 비밀번호: ${pin}\n\n👇 아래 버튼을 눌러 바로 참여하세요!`,
            link: {
              mobileWebUrl: shareUrl,
              webUrl: shareUrl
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
          console.warn('Kakao sendDefault notice, trying sendCustom:', defaultErr);
        }

        // 방법 2-B: 등록된 커스텀 템플릿이 있는 경우 커스텀 공유 시도
        try {
          window.Kakao.Share.sendCustom({
            templateId: Number(templateId),
            templateArgs: {
              title: `[Allmeet] ${title} 모임 초대장 💌`,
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
          console.warn('Kakao sendCustom failed:', customErr);
        }
      }
    }

    // 3. 모바일 환경: 시스템 네이티브 웹 공유 API (카카오톡 앱 및 단톡방 바로 선택)
    if (navigator.share && isMobile) {
      navigator.share({
        title: `[Allmeet] ${title} 모임 초대장 💌`,
        text: text,
        url: shareUrl
      }).catch((shareErr) => {
        if (shareErr && shareErr.name !== 'AbortError') {
          // 공유 실패 시 카카오톡 앱 딥링크 직접 실행
          window.location.href = 'kakaotalk://';
        }
      });
      return;
    }

    // 4. 모바일인데 Kakao SDK 및 navigator.share 실패 시 카카오톡 앱 직접 실행
    if (isMobile) {
      showToast('📢 초대 문구가 복사되었습니다! 카카오톡 앱을 실행합니다.');
      setTimeout(() => {
        window.location.href = 'kakaotalk://';
      }, 300);
      return;
    }

    // 5. PC/웹 환경: 카카오 공식 웹 공유 팝업 창 즉시 열기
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

    // 6. 최종 안내
    showToast('📢 초대 문구와 링크가 복사되었습니다! 카톡 대화방에 붙여넣기(Ctrl+V) 해주세요.');
  }

  // 상단 원스톱 카카오톡 초대 공유 버튼 (모든 탭에서 접근 가능)
  if (oneStopKakaoShareBtn) {
    oneStopKakaoShareBtn.addEventListener('click', () => {
      const { title, pin, shareUrl, text } = getFullInviteMessage();
      executeKakaoShare({ title, pin, shareUrl, text });
    });
  }

  // 시간표 확정 화면에서 카카오톡 공유 버튼
  const kakaoShareConfirmedBtn = document.getElementById('kakaoShareConfirmedBtn');
  if (kakaoShareConfirmedBtn) {
    kakaoShareConfirmedBtn.addEventListener('click', () => {
      if (!currentMeeting) return;
      const title = currentMeeting.title || currentMeeting.meeting_name || '올밋 모임';
      const pin = currentMeeting.password || '1234';
      const baseOrigin = getSharableBaseUrl();
      const shareUrl = `${baseOrigin}/m/${MEETING_ID}`;
      const schedule = currentMeeting.confirmed_schedule || [];
      const confirmedPlace = currentMeeting.confirmed_place;

      let schText = '';
      if (schedule && schedule.length > 0) {
        schText = schedule.map((s, idx) => `[${idx + 1}차] ${s.place_name}`).join(', ');
      } else if (confirmedPlace) {
        schText = `[확정 장소] ${confirmedPlace.place_name}`;
      }

      const text = `🎉 [Allmeet] "${title}" 모임 일정이 최종 확정되었습니다!\n${schText ? schText + '\n' : ''}🔗 상세 일정표 확인하기: ${shareUrl}`;
      executeKakaoShare({
        title: `${title} (일정 확정 🎉)`,
        pin: pin,
        shareUrl: shareUrl,
        text: text
      });
    });
  }

  // 단톡방 공유용 확정 안내 카드 복사 (S-03)
  async function copyConfirmedScheduleCard() {
    if (!currentMeeting) return;
    const title = currentMeeting.title || '모임';
    const shareUrl = `${window.location.origin}/m/${MEETING_ID}`;
    const schedule = currentMeeting.confirmed_schedule || [];
    const confirmedPlace = currentMeeting.confirmed_place;

    let lines = [];
    lines.push(`🎉 [올밋] "${title}" 모임 일정이 최종 확정되었습니다!`);
    if (currentMeeting.meeting_time) {
      lines.push(`📅 일시: ${currentMeeting.meeting_time}`);
    }
    lines.push('');
    lines.push('📍 [확정 동선 & 장소]');

    const stepSymbols = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
    if (schedule && schedule.length > 0) {
      schedule.forEach((item, idx) => {
        const itemTime = formatTimeOnly(item.time || item.time_slot);
        const stepNum = stepSymbols[idx] || `${idx + 1}`;
        lines.push(`▶ ${stepNum} ${item.round_title || `${idx + 1}차`}${itemTime ? ` (${itemTime})` : ''} : ${item.place_name}`);
        if (item.address) lines.push(`   주소: ${item.address}`);
        if (item.url) lines.push(`   링크: ${item.url}`);
        if (item.memo) lines.push(`   메모: ${item.memo}`);
      });
    } else if (confirmedPlace) {
      lines.push(`▶ ① 1차 : ${confirmedPlace.place_name}`);
      if (confirmedPlace.address) lines.push(`   주소: ${confirmedPlace.address}`);
      if (confirmedPlace.url) lines.push(`   링크: ${confirmedPlace.url}`);
      if (confirmedPlace.memo) lines.push(`   메모: ${confirmedPlace.memo}`);
    } else {
      lines.push('상세 일정이 조율 중입니다.');
    }

    lines.push('');
    lines.push(`🔗 상세 일정표 확인하기: ${shareUrl}`);

    const fullText = lines.join('\n');
    try {
      await navigator.clipboard.writeText(fullText);
      showToast('📢 단톡방 공유용 확정 안내 카드가 복사되었습니다!');
    } catch (e) {
      showToast('클립보드 복사에 실패했습니다.');
    }
  }

  if (copyConfirmedCardTopBtn) copyConfirmedCardTopBtn.addEventListener('click', copyConfirmedScheduleCard);
  if (copyConfirmedCardBtn) copyConfirmedCardBtn.addEventListener('click', copyConfirmedScheduleCard);

  // 정산 화면으로 이동 버튼 (S-04 연계)
  if (goToSettlementBtn) {
    goToSettlementBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const hostToken = localStorage.getItem(`host_token_${MEETING_ID}`) || '';
      const voterName = (localStorage.getItem('voter_name') || '').trim();
      let url = `/m/${MEETING_ID}/settlement`;
      const params = new URLSearchParams();
      if (hostToken) params.set('token', hostToken);
      if (voterName) params.set('nick', voterName);
      const q = params.toString();
      if (q) url += '?' + q;
      window.location.href = url;
    });
  }

  // 빈 상태에서 장소 등록으로 유도 버튼
  if (emptyAddPlaceBtn) {
    emptyAddPlaceBtn.addEventListener('click', () => {
      switchViewMode('recommend');
      window.location.hash = 'recommend';
      const target = document.getElementById('urlInput') || document.getElementById('placeNameInput');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => target.focus(), 300);
      }
    });
  }

  retryBtn.addEventListener('click', loadMeetingData);

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- 주최자 / 참여자 역할 탭 스위처 ---
  const roleCompactHostBtn = document.getElementById('roleCompactHostBtn');
  const roleCompactGuestBtn = document.getElementById('roleCompactGuestBtn');
  if (roleCompactHostBtn) {
    roleCompactHostBtn.addEventListener('click', () => {
      if (activeRoleMode !== 'host') {
        activeRoleMode = 'host';
        if (currentMeeting && currentMeeting.host_token && !hostToken) {
          hostToken = currentMeeting.host_token;
        }
        renderUI(currentMeeting);
        showToast('주최자 관리 뷰로 전환되었습니다.');
      }
    });
  }

  if (roleCompactGuestBtn) {
    roleCompactGuestBtn.addEventListener('click', () => {
      if (activeRoleMode !== 'guest') {
        activeRoleMode = 'guest';
        renderUI(currentMeeting);
        showToast('참여자 보기 뷰로 전환되었습니다.');
      }
    });
  }

  if (roleTabHostBtn) {
    roleTabHostBtn.addEventListener('click', () => {
      if (activeRoleMode !== 'host') {
        activeRoleMode = 'host';
        if (currentMeeting && currentMeeting.host_token && !hostToken) {
          hostToken = currentMeeting.host_token;
        }
        renderUI(currentMeeting);
        showToast('주최자 관리 뷰로 전환되었습니다.');
      }
    });
  }

  if (roleTabGuestBtn) {
    roleTabGuestBtn.addEventListener('click', () => {
      if (activeRoleMode !== 'guest') {
        activeRoleMode = 'guest';
        renderUI(currentMeeting);
        showToast('참여자 보기 뷰로 전환되었습니다.');
      }
    });
  }

  if (returnToHostViewBtn) {
    returnToHostViewBtn.addEventListener('click', () => {
      activeRoleMode = 'host';
      if (currentMeeting && currentMeeting.host_token && !hostToken) {
        hostToken = currentMeeting.host_token;
      }
      renderUI(currentMeeting);
      showToast('주최자 관리 뷰로 복귀했습니다.');
    });
  }

  initPlacesCollapseToggle();
  loadMeetingData();
});
