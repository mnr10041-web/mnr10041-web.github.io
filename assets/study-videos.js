/* ═══════════════════════════════════════════════════════════════════════════
   재민이의 공부 아지트 — ⑦ 동영상 탭
   · 방식 ① 공식 youtube-nocookie 임베드 (임베드 허용 확인 영상만)
       - iframe 은 pointer-events:none + 투명 터치 방지막으로 외부 이탈 0
       - 영상 아래 앱 자체 컨트롤바(재생/일시정지·시간·진행바·전체화면)를 YT IFrame API 로 연동
       - IFrame API 로드 실패·재생 불가 오류(150·101 등) 시 안내 + 자체 제작 영상 추천
   · 방식 ② 자체 제작 인터랙티브 Canvas 애니메이션 학습 영상 (오프라인 100%)
       - 재생/일시정지 · 진행바(드래그 즉시 이동) · 시간 표시 · 전체화면 · TTS/WebAudio 해설 ON/OFF
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var W = 960, H = 540;
  var FONT = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",system-ui,sans-serif';
  var EMOJI_FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';

  /* ── 주제 · 학년 · 방식 ─────────────────────────────── */
  var TOPICS = {
    sci_exp:  { sub: 'sci', label: '과학 · 실험',    short: '실험',     icon: '🧪' },
    sci_nat:  { sub: 'sci', label: '과학 · 자연',    short: '자연',     icon: '🌿' },
    sci_bio:  { sub: 'sci', label: '과학 · 생물',    short: '생물',     icon: '🦋' },
    sci_space:{ sub: 'sci', label: '과학 · 우주',    short: '우주',     icon: '🪐' },
    his_kr:   { sub: 'his', label: '역사 · 한국사',   short: '한국사',   icon: '🏯' },
    his_world:{ sub: 'his', label: '역사 · 세계사',   short: '세계사',   icon: '🏛️' },
    his_fig:  { sub: 'his', label: '역사 · 인물·사건', short: '인물·사건', icon: '👑' },
    eng_chant:{ sub: 'eng', label: '영어 · 챈트',    short: '챈트',     icon: '🎵' },
    eng_gram: { sub: 'eng', label: '영어 · 그래머',  short: '그래머',   icon: '📝' }
  };
  var TOPIC_ORDER = ['sci_exp','sci_nat','sci_bio','sci_space','his_kr','his_world','his_fig','eng_chant','eng_gram'];
  var GRADE_FILTERS = [
    { id: 'all', label: '전체' }, { id: 'elem13', label: '초1~3' }, { id: 'elem34', label: '초3~4' }, { id: 'elem46', label: '초4~6' },
    { id: 'mid13', label: '중1~3' }, { id: 'high13', label: '고1~3' }
  ];
  var GRADE_LABEL = { elem13: '초1~3', elem34: '초3~4', elem46: '초4~6', mid13: '중1~3', high13: '고1~3' };
  var SOURCE_FILTERS = [
    { id: 'all', label: '전체' },
    { id: 'self', label: '⭐ 자체 영상 (오프라인·외부이동 0)' },
    { id: 'embed', label: '🌐 공식 임베드' }
  ];

  /* ── 공식 임베드 영상 (oEmbed 200 확인 · 삭제·비공개·임베드 차단 0건) ──
     · 기본 재생: youtube-nocookie.com/embed/{id}?controls=0&rel=0&modestbranding=1&disablekb=1&fs=0&playsinline=1&enablejsapi=1
     · cc: true = 영어(챈트·그래머) 외 주제의 영어 음성 영상 → cc_load_policy=1&cc_lang_pref=ko&hl=ko 로 한국어 자막 기본 켜짐
       (sub: 'official' 공식 한국어 자막 트랙 · 'auto' 한국어 자동 번역 · 'cc' 자막 강제 + 아래 한글 핵심 요약(sum) 병행) */
  var EMBEDS = [
    /* 과학 · 실험 */
    { id: 'yt_rueQ2moBPDQ', ytid: 'rueQ2moBPDQ', title: '과학 실험 — 물의 성질', ch: 'EBS 키즈', topic: 'sci_exp', grades: ['elem46'] },
    { id: 'yt_9IlF62LJGFg', ytid: '9IlF62LJGFg', title: '과학 실험 — 밀도', ch: 'EBS 키즈', topic: 'sci_exp', grades: ['elem46'] },
    { id: 'yt_s7EDCxAqMdA', ytid: 's7EDCxAqMdA', title: '과학 실험 — 표면장력', ch: 'EBS 키즈', topic: 'sci_exp', grades: ['elem34','elem46'] },
    { id: 'yt_i91IzvhXyR8', ytid: 'i91IzvhXyR8', title: '폭발하는 화산을 직접 만들어 보자! (화산과 지진)', ch: '국립과천과학관', topic: 'sci_exp', grades: ['elem34','elem46'] },
    { id: 'yt_svcLqNpPEl0', ytid: 'svcLqNpPEl0', title: '온라인 사이언스쇼 — 베르누이의 원리 실험편', ch: '국립과천과학관', topic: 'sci_exp', grades: ['elem46','mid13'] },
    { id: 'yt_ke4tvdJBoPM', ytid: 'ke4tvdJBoPM', title: "자두를 일주일간 두면 생기는 일 (자연발생설 실험)", ch: "긱블 Geekble", topic: 'sci_exp', grades: ['elem46','mid13'], desc: "긱블의 직접 실험 시리즈. 자두가 썩어가는 과정을 통해 생물이 저절로 생긴다는 자연발생설이 왜 틀렸는지 살펴봐요." },
    { id: 'yt_W_oDaNr53PQ', ytid: 'W_oDaNr53PQ', title: "삼중 진자운동 — 예측하기 힘든 물리학 실험", ch: "긱블 Geekble", topic: 'sci_exp', grades: ['mid13','high13'], desc: "혼돈과 예측 불가능성을 보여주는 물리학 실험. 삼중 진자의 움직임이 왜 예측하기 어려운지 알아봐요." },
    { id: 'yt_oUJpHZGT4QA', ytid: 'oUJpHZGT4QA', title: "비행기에 물을 들고 탈 수 없는 진짜 이유", ch: "코코보라", topic: 'sci_exp', grades: ['elem34','elem46'], desc: "기압과 물의 끓는점을 실험으로 풀어내는 코코보라의 초등 과학. 비행기 안에서 물을 들고 갈 수 없는 이유를 알아봐요." },
    { id: 'yt_4H3km103WC0', ytid: '4H3km103WC0', title: "물에 닿으면 폭발하는 금속, 방수 코팅해서 던지면?", ch: "코코보라", topic: 'sci_exp', grades: ['elem46','mid13'], desc: "나트륨·칼륨처럼 물과 만나면 격렬하게 반응하는 금속. 방수 코팅을 하면 어떻게 될지 실험해 봐요." },
    { id: 'yt_4hBwgwqgXeE', ytid: '4hBwgwqgXeE', title: "배터리는 왜 폭발할까? 내부 구조를 알면 답이 보인다!", ch: "과학쿠키 [Science Cookie]", topic: 'sci_exp', grades: ['mid13','high13'], desc: "배터리 내부 구조와 폭발 원리를 하나씩 풀어 주는 과학쿠키의 해설. 안전한 배터리 사용법도 함께 알아봐요." },
    { id: 'yt_ekUbBot8tDA', ytid: 'ekUbBot8tDA', title: "5 Easy At Home Science Experiments w/ Mark Rober (집에서 하는 쉬운 과학 실험 5가지)", ch: "CrunchLabs · Mark Rober", topic: 'sci_exp', grades: ['elem46','mid13'], cc: true, sub: 'cc', desc: "마크 로버와 크런치랩스가 집에서 해 볼 수 있는 쉬운 과학 실험 5가지를 소개해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["집에서 쉽게 구할 수 있는 재료로 하는 과학 실험 5가지를 보여줘요.", "실험마다 왜 그런 일이 일어나는지 과학 원리를 짧고 재미있게 설명해요.", "직접 따라 하기 전에 안전수칙을 꼭 확인하고 어른과 함께 해요.", "마크 로버 특유의 유머와 CG로 실험 원리를 더 쉽게 이해할 수 있어요."] },
    { id: 'yt_I5-dI74zxPg', ytid: 'I5-dI74zxPg', title: "How To See Germs Spread Experiment (세균이 퍼지는 걸 눈으로 보기)", ch: "Mark Rober", topic: 'sci_exp', grades: ['elem46','mid13'], cc: true, sub: 'cc', desc: "마크 로버가 형광 가루로 세균이 얼마나 쉽게 퍼지는지 보여 줘요. 손 씻기가 왜 중요한지 알 수 있어요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["손에 형광 가루를 묻히고 학교와 시설을 돌며 어디까지 옮기는지 확인해요.", "가루가 문손잡이, 얼굴, 음식 등으로 쉽게 퍼지는 모습을 빛으로 보여 줘요.", "비누로 20초 이상 꼼꼼히 손을 씻으면 가루가 거의 사라진다는 걸 보여 줘요.", "기침 예절과 손 씻기가 감염병 예방에 얼마나 중요한지 알려 줘요."] },
    { id: 'yt_rqvahvwk50E', ytid: 'rqvahvwk50E', title: "Science Experiments at Home! — Emily's Wonder Lab (집에서 하는 신기한 과학 실험)", ch: "Netflix Jr. · Emily's Wonder Lab", topic: 'sci_exp', grades: ['elem34','elem46'], cc: true, sub: 'cc', desc: "넷플릭스 주니어의 Emily's Wonder Lab에서 집에서 쉽게 따라 할 수 있는 과학 실험을 소개해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["집에 있는 재료로 할 수 있는 신기한 과학 실험들을 보여 줘요.", "실험 결과가 왜 그렇게 되는지 간단한 과학 원리로 설명해요.", "어른의 도움을 받아 안전하게 따라 해 볼 수 있어요.", "실험을 좋아하는 아이들이 과학을 놀이처럼 즐길 수 있게 해 줘요."] },
    { id: 'yt_yJ8NCEQIRQ8', ytid: 'yJ8NCEQIRQ8', title: "DIY Lava Lamp Science Experiment (나만의 용암 램프 만들기)", ch: "Netflix Jr. · Emily's Wonder Lab", topic: 'sci_exp', grades: ['elem34','elem46'], cc: true, sub: 'cc', desc: "물과 식용유, 발포정으로 용암 램프를 만드는 짧은 실험. 밀도와 기체의 성질을 배워요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["물과 식용유를 섞으면 서로 섞이지 않고 층이 나뉘는 것을 보여 줘요.", "발포정에서 나온 작은 기포가 물을 위로 올렸다 내리며 용암 램프처럼 보여요.", "물과 기름의 밀도 차이, 기체의 힘을 실험으로 확인할 수 있어요.", "집에서 쉽게 따라 할 수 있는 안전한 실험이에요."] },
    { id: 'yt_F2viSraBe0k', ytid: 'F2viSraBe0k', title: "Science Max | EGG DROP | Experiments (달걀 떨어뜨리기 대실험)", ch: "Science Max - Scholastic", topic: 'sci_exp', grades: ['elem46','mid13'], cc: true, sub: 'cc', desc: "스칼라스틱 Science Max가 달걀을 깨지지 않게 떨어뜨리는 방법을 대형 실험으로 보여 줘요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["달걀을 떨어뜨려도 깨지지 않게 보호하는 방법을 여러 가지로 실험해요.", "충격을 오래 버티게 하는 구조와 재료의 원리를 알려 줘요.", "작은 실험을 점점 크게 확대하며 과학 원리를 확인해요.", "직접 충격 흡수 장치를 설계해 볼 수 있는 아이디어를 줘요."] },
    { id: 'yt_BEdfwxKCSPc', ytid: 'BEdfwxKCSPc', title: "Blippi's Cool Science Experiments! (블리피의 신기한 과학 실험)", ch: "Blippi Wonders", topic: 'sci_exp', grades: ['elem34','elem46'], cc: true, sub: 'cc', desc: "블리피가 신기한 과학 실험을 하며 과학의 즐거움을 알려 줘요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["블리피가 여러 가지 신기한 과학 실험을 직접 해 보며 원리를 알아봐요.", "재료가 어떻게 변하는지 관찰하고, 왜 그런지 쉽게 설명해요.", "어린이 눈높이의 쉬운 말과 장난감 같은 소품으로 실험을 보여 줘요.", "실험 후에는 집에서도 해 볼 수 있는 활동을 제안해요."] },
    { id: 'yt_g20JZ2HNZaw', ytid: 'g20JZ2HNZaw', title: "The Best and Worst Prediction in Science (과학 최고·최악의 예측)", ch: "Veritasium", topic: 'sci_exp', grades: ['high13'], cc: true, sub: 'cc', desc: "베리타시엄이 과학에서 가장 성공한 예측과 가장 크게 틀린 예측을 비교해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["양자역학은 전자의 움직임을 매우 정확하게 예측하지만, 중력과 우주 팽창 계산에는 큰 오류가 있었어요.", "진공 에너지의 크기를 예측한 값과 실제 관측값이 10의 120제곱 배나 차이 나요.", "이 차이를 ‘우주 상수 문제’라고 부르며 현대 물리학의 가장 큰 수수께끼 중 하나예요.", "예측이 틀렸을 때 오히려 새로운 과학이 발견된다는 점을 영상이 강조해요."] },
    /* 과학 · 자연 */
    { id: 'yt_wpSdGZM881E', ytid: 'wpSdGZM881E', title: '식물 뿌리의 작용 (EBS 클립뱅크)', ch: 'EBS', topic: 'sci_nat', grades: ['elem46'] },
    { id: 'yt_jkysjMFk1ts', ytid: 'jkysjMFk1ts', title: '지구의 밥 (EBS 클립뱅크)', ch: 'EBS', topic: 'sci_nat', grades: ['elem34','elem46'] },
    { id: 'yt_hl65NkpEW-M', ytid: 'hl65NkpEW-M', title: '식물의 지혜 — 다큐프라임', ch: 'EBS', topic: 'sci_nat', grades: ['mid13'] },
    { id: 'yt_EEvBV8mBG9o', ytid: 'EEvBV8mBG9o', title: '멸종위기종이 사라진다면 인간도 큰일난다고?', ch: '국립생태원', topic: 'sci_nat', grades: ['mid13'] },
    { id: 'yt_okkCKSZeUww', ytid: 'okkCKSZeUww', title: '내일을 위한 공존 — 전국자연환경조사', ch: '국립생태원', topic: 'sci_nat', grades: ['mid13','high13'] },
    { id: 'yt_EPIjXqR0gac', ytid: 'EPIjXqR0gac', title: "북극에서 본 기후 변화의 현장 — 아름다웠던 북극에서 무서운 변화를 보다", ch: "과학쿠키 [Science Cookie]", topic: 'sci_nat', grades: ['mid13','high13'], desc: "과학쿠키가 직접 다녀온 북극 탐방기. 빙하와 북극의 변화를 통해 기후 변화가 현실임을 보여 줘요." },
    { id: 'yt_NVH-NFIwACo', ytid: 'NVH-NFIwACo', title: "예천곤충생태원 탐방기 — 역대급 곤충들이 한 자리에", ch: "에그박사 Egg&Bugs", topic: 'sci_nat', grades: ['elem34','elem46'], desc: "에그박사가 국내 최대 곤충생태원을 찾아가 다양한 곤충과 생물을 관찰해요." },
    { id: 'yt_O-8HyWSUAZE', ytid: 'O-8HyWSUAZE', title: "공룡은 왜 멸종했을까?", ch: "주니토니 - 인기 동요・동화", topic: 'sci_nat', grades: ['elem13','elem34'], desc: "주니토니 동요로 공룡 멸종 이유(소행성 충돌, 화산 활동 등)를 쉽고 재미있게 배워요." },
    /* 과학 · 생물 */
    { id: 'yt_CqumVEwbwWI', ytid: 'CqumVEwbwWI', title: '초등 과학 개념잡기 — 동물 이야기', ch: 'EBS Learning', topic: 'sci_bio', grades: ['elem34'] },
    { id: 'yt_NAe7ujPtuSQ', ytid: 'NAe7ujPtuSQ', title: '초등 과학 개념잡기 — 작은 생물 이야기', ch: 'EBS Learning', topic: 'sci_bio', grades: ['elem46'] },
    { id: 'yt_ajRu2rNg1JU', ytid: 'ajRu2rNg1JU', title: '여름철 반가운 생물 (키즈 사이언스 뉴스)', ch: '국립어린이과학관', topic: 'sci_bio', grades: ['elem34'] },
    { id: 'yt_X95Oiu9xaKc', ytid: 'X95Oiu9xaKc', title: '곤충의 생김새, 곤충마다 어떻게 다를까요?', ch: '국립어린이과학관', topic: 'sci_bio', grades: ['elem13','elem34'] },
    { id: 'yt_E4dPOn96LPI', ytid: 'E4dPOn96LPI', title: '쏙쏙 과학이야기 — 육식을 하는 식물이 있을까?', ch: '국립어린이과학관', topic: 'sci_bio', grades: ['elem46'] },
    { id: 'yt_jXA-7wuJgBI', ytid: 'jXA-7wuJgBI', title: '동물들의 슬기로운 겨울 생활 (KSN 13화)', ch: '국립어린이과학관', topic: 'sci_bio', grades: ['elem13','elem34'] },
    { id: 'yt_Gh18KGCwIB4', ytid: 'Gh18KGCwIB4', title: "곤충계 최강 사냥꾼! 사마귀의 모든 것", ch: "에그박사 Egg&Bugs", topic: 'sci_bio', grades: ['elem34','elem46'], desc: "에그박사가 사마귀의 생김새와 사냥 방식을 관찰하며 알려 줘요." },
    { id: 'yt_9vQnKO_2kKk', ytid: '9vQnKO_2kKk', title: "Giant Pacific Octopus 🐙 | Amazing Animals (큰태평양문어)", ch: "Nat Geo Kids", topic: 'sci_bio', grades: ['elem34','elem46'], cc: true, sub: 'cc', desc: "내셔널지오그래픽 키즈가 큰태평양문어의 생김새와 생태를 1분 남짓 영상으로 소개해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["큰태평양문어는 8개의 긴 팔에 수천 개의 빨판이 있어요.", "빨판으로 먹이를 잡고, 몸색을 바꿔 바위와 모래에 위장해요.", "문어는 심장이 3개이고, 피는 푸른색(구리 성분)이에요.", "영상은 문어의 크기, 서식지, 먹이를 간단히 알려 줘요."] },
    { id: 'yt_J20eXhZTHEo', ytid: 'J20eXhZTHEo', title: "Cheetah | Amazing Animals (치타)", ch: "Nat Geo Kids", topic: 'sci_bio', grades: ['elem34','elem46'], cc: true, sub: 'cc', desc: "치타가 왜 육상 동물 중 가장 빠른지 내셔널지오그래픽 키즈가 소개해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["치타는 시속 100km가 넘는 속도로 달릴 수 있는 육상 최고의 단거리 선수예요.", "유연한 몸과 긴 꼬리, 발톱으로 방향을 빠르게 바꾸며 달려요.", "검은 눈물 자국은 햇빛을 막아 사냥에 도움을 줘요.", "하지만 오래 달리면 체온이 올라가 금방 사냥을 멈춰야 해요."] },
    { id: 'yt__vBhyptG77I', ytid: '_vBhyptG77I', title: "아프리카왕달팽이가 아프리카를 벗어나면 벌어지는 일!", ch: "과학드림 [Science Dream]", topic: 'sci_bio', grades: ['mid13','high13'], desc: "외래종으로 퍼진 아프리카왕달팽이가 생태계에 어떤 영향을 주는지 과학드림이 이야기해요." },
    { id: 'yt_TBCqUhSTYhE', ytid: 'TBCqUhSTYhE', title: "엄청나게 깨끗한 순수한 물에서 물고기가 살 수 있을까요?", ch: "코코보라", topic: 'sci_bio', grades: ['elem46'], desc: "증류수처럼 아주 깨끗한 물에 물고기를 넣으면 어떻게 될지 실험으로 알아봐요. (삼투압)" },
    /* 과학 · 우주 */
    { id: 'yt_yhsqQlJ0kac', ytid: 'yhsqQlJ0kac', title: '태양계가 뭘까? (딩동댕유치원)', ch: 'EBS 키즈', topic: 'sci_space', grades: ['elem13'] },
    { id: 'yt_09l0VgcQ1sY', ytid: '09l0VgcQ1sY', title: '레이의 우주 대모험 — 태양계의 끝은 어디일까', ch: 'EBS 키즈', topic: 'sci_space', grades: ['elem13'] },
    { id: 'yt_RT4OO0TFLHw', ytid: 'RT4OO0TFLHw', title: "The Solar System's Formation (태양계의 탄생)", ch: 'NASA Space Place', topic: 'sci_space', grades: ['elem46'], cc: true, sub: 'auto', desc: "NASA의 어린이 과학 채널 Space Place 영상. 태양계가 어떻게 만들어졌는지 영어로 설명해요. 한국어 자동 번역 자막이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["약 46억 년 전 거대한 가스와 먼지 구름(태양 성운)이 회전하며 가운데에 태양이 만들어졌어요.", "남은 먼지와 가스는 원반 모양으로 돌며 서로 뭉쳐 작은 천체(미행성)가 되었어요.", "이 천체들이 중력으로 충돌·합체하며 수성·금성·지구·화성 같은 행성이 되었어요.", "바깥쪽의 차가운 가스와 얼음은 목성·토성 같은 거대 행성으로 자라났답니다."] },
    { id: 'yt_o33NZIlfKys', ytid: 'o33NZIlfKys', title: "Our Moon Isn't the Only Moon! (달만 위성이 아니라고?)", ch: 'NASA Space Place', topic: 'sci_space', grades: ['elem34','elem46'], cc: true, sub: 'auto', desc: "달 외에도 다른 행성의 위성들이 어떤 모습인지 NASA Space Place가 소개해요. 한국어 자동 번역 자막이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["우리 달처럼 다른 행성에도 여러 위성이 있어요.", "목성과 토성에는 수십~수백 개의 위성이 있고, 각자 독특한 모습을 가지고 있어요.", "화성의 작은 위성 포보스·데이모스, 토성의 타이탄처럼 흥미로운 위성들을 소개해요.", "위성은 행성 주위를 도는 천체로, 행성마다 위성의 수와 생김새가 달라요."] },
    { id: 'yt_UDCyLAAqD9s', ytid: 'UDCyLAAqD9s', title: 'Exoplanets — Searching for Other Planets Like Ours', ch: 'NASA Space Place', topic: 'sci_space', grades: ['mid13'], cc: true, sub: 'auto', desc: "태양계 밖 다른 별 주위를 도는 외계 행성(엑소플래닛)을 찾는 방법을 NASA가 설명해요. 한국어 자동 번역 자막이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["외계 행성은 우리 태양계 밖, 다른 별 주위를 도는 행성을 말해요.", "행성이 별 앞을 지날 때 별빛이 살짝 어두워지는 방법(트랜짓)으로 찾아내요.", "행성이 별을 흔드는 정도를 측정하거나, 직접 빛을 관측하는 방법도 있어요.", "지구처럼 물이 있을 만한 환경의 외계 행성을 찾아 생명체 가능성을 연구해요."] },
    { id: 'yt_ZSD_rq6X1dU', ytid: 'ZSD_rq6X1dU', title: '우주의 끝은 어디일까? 관측 가능한 우주 크기 비교', ch: 'EBS 컬렉션 - 사이언스', topic: 'sci_space', grades: ['mid13','high13'] },
    { id: 'yt_vyUnzfMh-zA', ytid: 'vyUnzfMh-zA', title: 'The journey to Pluto, the farthest world ever explored', ch: 'TED-Ed', topic: 'sci_space', grades: ['high13'], cc: true, sub: 'official', desc: "TED-Ed 애니메이션. 뉴호라이즌스 호가 명왕성에 도달하기까지의 여정을 소개해요. 공식 한국어 자막 트랙이 있으며 기본으로 켜집니다.", sum: ["뉴호라이즌스 호는 2006년 발사되어 약 9년 반 동안 50억 km를 날아 2015년 명왕성에 도착했어요.", "명왕성은 1930년 발견됐지만, 카이퍼 벨트의 여러 천체가 발견되며 2006년 왜소행성으로 분류가 바뀌었어요.", "명왕성에는 질소 얼음으로 덮인 ‘하트’ 모양 평원과 3km 높이의 얼음 산이 있어요.", "뉴호라이즌스 호는 명왕성을 스쳐 지나가며 인류 최초로 가까이서 사진과 자료를 보내왔어요."] },
    { id: 'yt_Zwio017lPUw', ytid: 'Zwio017lPUw', title: "달의 뒷면은 왜 앞면과 완전히 다를까? — 인류가 밝혀낸 달의 두 얼굴", ch: "우주아저씨", topic: 'sci_space', grades: ['mid13','high13'], desc: "달의 앞면과 뒷면이 왜 이렇게 다른지 인류의 탐사 자료로 풀어내는 우주아저씨의 다큐." },
    { id: 'yt_tHXwKS_NQNI', ytid: 'tHXwKS_NQNI', title: "태양계의 진짜 끝은 어디일까? — 보이저 1호도 아직 벗어나지 못한 세계", ch: "우주아저씨", topic: 'sci_space', grades: ['high13'], desc: "보이저 1호와 명왕성 너머의 경계(카이퍼 벨트, 오르트 구름)까지 태양계의 진짜 크기를 알아봐요." },
    { id: 'yt_GQ7EABNM5yE', ytid: 'GQ7EABNM5yE', title: "관측 사상 가장 밝은 별이 태양 위치에 온다면?", ch: "실감나는 우주", topic: 'sci_space', grades: ['mid13','high13'], desc: "관측된 가장 밝은 별이 태양 자리에 오면 태양계가 어떻게 되는지 시뮬레이션으로 체감해요." },
    { id: 'yt_1R5wa3M8BuI', ytid: '1R5wa3M8BuI', title: "외계 행성들에서는 어떤 풍경이 보일까? — 우주 시뮬레이션", ch: "실감나는 우주", topic: 'sci_space', grades: ['mid13','high13'], desc: "외계 행성 표면에서 바라본 하늘과 풍경을 우주 시뮬레이션으로 상상해 봐요." },
    { id: 'yt_uVunkEp0q9Q', ytid: 'uVunkEp0q9Q', title: "태양계 크기 비교 — 태양이 99%를 차지한다고?", ch: "코스모스웩", topic: 'sci_space', grades: ['elem46','mid13'], desc: "태양과 행성들의 크기를 비교해 보며 태양계의 질량 대부분이 태양이라는 사실을 배워요." },
    { id: 'yt_rKzIQlMWSVY', ytid: 'rKzIQlMWSVY', title: "우주 역사를 바꾼 항법 '스윙바이' — 태양계 티키타카", ch: "코스모스웩", topic: 'sci_space', grades: ['mid13'], desc: "행성의 중력을 이용해 우주선 속도를 바꾸는 스윙바이 항법을 2분 만에 정리해요." },
    { id: 'yt_o1RL9ajumF4', ytid: 'o1RL9ajumF4', title: "누리호 3차 발사 완벽해부! (비행 전 과정 Full 영상)", ch: "엘랑의 우주정복", topic: 'sci_space', grades: ['mid13','high13'], desc: "우리나라 발사체 누리호 3차 발사의 비행 전 과정을 단계별로 해설해요." },
    { id: 'yt_QFQgwTc9_FY', ytid: 'QFQgwTc9_FY', title: "우주에서 가장 큰 별 R136a1 — 지구 1.3경 개가 들어가는 괴물", ch: "고구마머리 '만약' 유튜버", topic: 'sci_space', grades: ['mid13','high13'], desc: "고구마머리가 지금까지 발견된 가장 큰 별 R136a1의 크기와 특징을 비교하며 소개해요." },
    { id: 'yt_nU5LeOQO-Qk', ytid: 'nU5LeOQO-Qk', title: "만약 안드로메다 은하와 우리 은하가 충돌한다면?", ch: "고구마머리 '만약' 유튜버", topic: 'sci_space', grades: ['elem46','mid13'], desc: "약 45억 년 뒤로 예상되는 안드로메다 은하와 우리 은하의 충돌을 상상해 봐요." },
    { id: 'yt_9fAyGx6R7HA', ytid: '9fAyGx6R7HA', title: "우리 태양계 안쪽까지 들어왔었던 외계의 항성 '숄츠의 별'", ch: "신박과학", topic: 'sci_space', grades: ['mid13','high13'], desc: "태양계 곁을 지나간 것으로 추정되는 숄츠의 별 이야기로 태양계의 이웃을 알아봐요." },
    { id: 'yt_Vur832hIn0k', ytid: 'Vur832hIn0k', title: "우주 끝을 촬영하면 보이는 것", ch: "1분과학 이재범", topic: 'sci_space', grades: ['mid13','high13'], desc: "관측 가능한 우주의 끝을 촬영하면 무엇이 보이는지 1분과학 특유의 스토리텔링으로 이야기해요." },
    { id: 'yt_X8Q00f5xbgs', ytid: 'X8Q00f5xbgs', title: "우주에는 어떤 행성들이 있을까요? — 주니토니와 우주 탐험", ch: "주니토니 - 인기 동요・동화", topic: 'sci_space', grades: ['elem13'], desc: "주니토니와 함께 태양계의 8개 행성을 동요와 함께 탐험해요." },
    { id: 'yt_uwXEbWpvRlw', ytid: 'uwXEbWpvRlw', title: "태양계 행성 — 수성부터 해왕성까지 (The Eight Planets)", ch: "주니토니 - 인기 동요・동화", topic: 'sci_space', grades: ['elem13'], desc: "수성·금성·지구·화성·목성·토성·천왕성·해왕성을 노래로 외워요." },
    { id: 'yt_mQrlgH97v94', ytid: 'mQrlgH97v94', title: "The Planet Song - 8 Planets of the Solar System Song for Kids", ch: "KLT", topic: 'sci_space', grades: ['elem13','elem34'], cc: true, sub: 'cc', desc: "KLT의 태양계 8개 행성 노래. 영어로 행성 이름과 특징을 신나게 배워요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["수성, 금성, 지구, 화성, 목성, 토성, 천왕성, 해왕성 8개 행성을 노래로 소개해요.", "각 행성의 크기 순서와 특징(가장 뜨거운 금성, 고리가 있는 토성 등)을 알려 줘요.", "영어 행성 이름의 발음을 노래로 자연스럽게 익힐 수 있어요.", "반복되는 후렴으로 행성 순서를 외우기 좋아요."] },
    { id: 'yt_KsF_hdjWJjo', ytid: 'KsF_hdjWJjo', title: "The Solar System — our home in space (우리 집, 태양계)", ch: "Kurzgesagt – In a Nutshell", topic: 'sci_space', grades: ['mid13','high13'], cc: true, sub: 'cc', desc: "쿠르츠게작트가 태양계의 탄생과 구성을 아름다운 애니메이션으로 정리해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["약 46억 년 전 거대한 가스와 먼지 구름이 수축하며 태양과 행성들이 만들어졌어요.", "태양계에는 8개의 행성과 왜소행성, 달, 소행성, 혜성 등이 있어요.", "안쪽은 작고 단단한 행성, 바깥쪽은 거대한 가스·얼음 행성으로 나뉘어요.", "태양계는 은하수에 있는 수천억 개의 행성계 중 하나에 불과해요."] },
    { id: 'yt_isdLel273rQ', ytid: 'isdLel273rQ', title: "The Paradox of an Infinite Universe (무한 우주의 역설)", ch: "Kurzgesagt – In a Nutshell", topic: 'sci_space', grades: ['high13'], cc: true, sub: 'cc', desc: "우주가 무한하다면 어떤 일이 생길지, 무한의 역설을 쿠르츠게작트가 설명해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["우주의 크기가 무한하다면 같은 모습의 지구와 우리가 어딘가에 또 존재할 수 있어요.", "관측 가능한 우주는 유한하지만, 그 바깥까지 우주가 이어지는지는 아직 모릅니다.", "무한과 유한의 개념을 비교하며 우주의 형태를 어떻게 상상할 수 있는지 이야기해요.", "우주의 크기와 끝에 대한 과학자들의 생각을 애니메이션으로 쉽게 풀어 줘요."] },
    { id: 'yt_LrS1uze8vbE', ytid: 'LrS1uze8vbE', title: "지구의 자전 — 낮과 밤은 왜 생길까? (별별실험실)", ch: "YTN 사이언스", topic: 'sci_space', grades: ['elem46','mid13'], desc: "YTN 사이언스 별별실험실이 지구의 자전과 낮과 밤이 생기는 이유를 실험과 모형으로 설명해요." },
    { id: 'yt_joq-IUFNkrw', ytid: 'joq-IUFNkrw', title: "Explore the Solar System: The Rocky Planets (태양계의 암석 행성)", ch: "SciShow Kids", topic: 'sci_space', grades: ['elem46'], cc: true, sub: 'cc', desc: "SciShow Kids가 수성·금성·지구·화성 같은 암석 행성들의 특징을 소개해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["태양에 가까운 네 행성(수성·금성·지구·화성)은 단단한 표면을 가진 암석 행성이에요.", "수성은 태양에 가장 가깝고 크기가 작으며, 낮과 밤의 온도 차가 매우 커요.", "금성은 두꺼운 이산화탄소 대기로 가장 뜨거운 행성이에요.", "화성은 붉은 흙과 산화철 때문에 빨갛게 보이고, 탐사선이 활발히 탐사해요."] },
    { id: 'yt_0b3GcLE4Vlg', ytid: '0b3GcLE4Vlg', title: "What Is the Sun? (태양은 무엇일까?)", ch: "SciShow Kids", topic: 'sci_space', grades: ['elem34','elem46'], cc: true, sub: 'cc', desc: "SciShow Kids가 태양이 무엇으로 이루어졌고 왜 빛과 열을 내는지 알려 줘요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["태양은 지구보다 훨씬 큰, 뜨거운 가스로 이루어진 별이에요.", "태양 중심부에서 수소가 헬륨으로 바뀌는 핵융합으로 빛과 열을 만들어요.", "태양의 에너지가 지구에 도달해 낮이 밝아지고 날씨와 생명 활동이 가능해요.", "태양은 지구에서 가장 가까운 별이고, 태양계의 중심이에요."] },
    { id: 'yt_Hx9TwM4Pmhc', ytid: 'Hx9TwM4Pmhc', title: "The Science of Jetpacks and Rockets! (제트팩과 로켓의 과학)", ch: "Veritasium", topic: 'sci_space', grades: ['elem46','mid13'], cc: true, sub: 'cc', desc: "베리타시엄이 제트팩과 로켓이 어떻게 하늘을 나는지, 뉴턴의 운동 법칙으로 설명해요. 한국어 자막(cc_load_policy=1·cc_lang_pref=ko·hl=ko)이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["로켓은 아래로 가스를 뿜어내고, 그 반작용으로 위로 올라가요(뉴턴의 제3법칙).", "제트팩도 같은 원리지만 연료를 조금씩 내뿜어 사람을 띄워요.", "무게와 추력의 균형, 연료의 양이 로켓 비행을 결정해요.", "우주에서는 공기가 없어도 로켓은 자기 연료를 뿜으며 계속 날아갈 수 있어요."] },
    /* 역사 · 한국사 */
    { id: 'yt_VOvU0X0GGzQ', ytid: 'VOvU0X0GGzQ', title: '한국사 시간여행 — 세종대왕, 백성을 춤추게 하다 (상)', ch: 'EBS 키즈', topic: 'his_kr', grades: ['elem34','elem46'] },
    { id: 'yt_jGGz0DKgU5Q', ytid: 'jGGz0DKgU5Q', title: '한국사 시간여행 — 세종대왕, 백성을 춤추게 하다 (하)', ch: 'EBS 키즈', topic: 'his_kr', grades: ['elem46'] },
    { id: 'yt_eZYMG70K_U8', ytid: 'eZYMG70K_U8', title: '역사가 술술 — 최치원 · 후삼국을 통일한 왕건', ch: 'EBS 키즈', topic: 'his_kr', grades: ['elem46'] },
    { id: 'yt_D_PcSM4WUOk', ytid: 'D_PcSM4WUOk', title: '역사가 술술 — 의자왕 · 삼국통일의 주역 김유신', ch: 'EBS 키즈', topic: 'his_kr', grades: ['elem46'] },
    { id: 'yt_dnqAvRZnrU0', ytid: 'dnqAvRZnrU0', title: '남한산성, 세계유산이 된 까닭은?', ch: '국가유산채널', topic: 'his_kr', grades: ['mid13'] },
    { id: 'yt_evExpvpOS0s', ytid: 'evExpvpOS0s', title: '한국의 세계유산 시리즈 — 불국사편', ch: '국가유산청', topic: 'his_kr', grades: ['elem46','mid13'] },
    { id: 'yt_P3eG68iRa1k', ytid: 'P3eG68iRa1k', title: "8.15 광복과 분단 — 백범 김구, 카이로 회담과 포츠담 선언", ch: "지니스쿨 역사 GeniSchool History", topic: 'his_kr', grades: ['elem46','mid13'], desc: "지니스쿨 역사 스토리 애니메이션. 1945년 광복과 분단 과정을 김구 선생의 이야기를 중심으로 배워요." },
    { id: 'yt_c1gqwZNxgN4', ytid: 'c1gqwZNxgN4', title: "철의 왕국 가야 — 해상무역의 중심지 금관가야", ch: "지니스쿨 역사 GeniSchool History", topic: 'his_kr', grades: ['elem46'], desc: "철과 해상 무역으로 번성한 가야의 역사를 애니메이션으로 배워요." },
    { id: 'yt_1s2nlls-OnM', ytid: '1s2nlls-OnM', title: "살수대첩의 영웅 을지문덕 — 고구려 vs 수나라", ch: "지니스쿨 역사 GeniSchool History", topic: 'his_kr', grades: ['elem46'], desc: "을지문덕 장군이 이끈 살수대첩과 고구려의 승리를 이야기로 배워요." },
    { id: 'yt_mYuPAXxEJpM', ytid: 'mYuPAXxEJpM', title: "한국사 대모험 애니메이션 1~7화 이어보기 — 세종대왕·이순신·안중근", ch: "설쌤TV", topic: 'his_kr', grades: ['elem34','elem46'], desc: "설민석 선생님과 함께하는 초등 한국사 애니메이션 1~7화를 이어서 시청해요. 세종대왕, 이순신, 안중근, 허준, 단군왕검, 선덕여왕, 정약용 이야기." },
    { id: 'yt_8upt2ZSrn3U', ytid: '8upt2ZSrn3U', title: "설쌤과 함께라면 한국사도 재미있게! — 초등 한국사 첫걸음", ch: "상상과 지식을 싣는 단꿈e", topic: 'his_kr', grades: ['elem46'], desc: "단꿈e의 설쌤 한국사 맛보기. 초등학생이 한국사를 처음 만날 때 알아둘 핵심을 이야기로 풀어 줘요." },
    { id: 'yt_KiEvXgXvVxg', ytid: 'KiEvXgXvVxg', title: "[초등별개념1] 2강 최초의 국가 고조선", ch: "최태성 초등TV", topic: 'his_kr', grades: ['elem46'], desc: "큰별쌤 최태성 선생님의 초등 한국사 개념 강의. 우리 역사의 시작인 고조선을 판서와 함께 배워요." },
    { id: 'yt_7Uq28sVFHG4', ytid: '7Uq28sVFHG4', title: "[초등별개념1] 10강 조선의 탄생", ch: "최태성 초등TV", topic: 'his_kr', grades: ['elem46'], desc: "최태성 선생님의 초등 한국사 개념 강의. 조선이 건국되어 나라의 틀을 잡아 가는 과정을 배워요." },
    { id: 'yt_VeP0rusSeY0', ytid: 'VeP0rusSeY0', title: "중3역사 — 삼국의 성립과 발전", ch: "빡공시대TV", topic: 'his_kr', grades: ['mid13'], desc: "빡공시대 람보쌤의 중3 역사 강의. 고구려·백제·신라 삼국의 성립과 전성기를 정리해요." },
    { id: 'yt_vNPZi1q7iLs', ytid: 'vNPZi1q7iLs', title: "중3역사 — 선사문화와 고조선", ch: "빡공시대TV", topic: 'his_kr', grades: ['mid13'], desc: "빡공시대 람보쌤의 중3 역사 강의. 구석기·신석기 시대의 생활과 고조선의 성립을 정리해요." },
    { id: 'yt_JGoAAhPOZFw', ytid: 'JGoAAhPOZFw', title: "[기본별개념] 3강 고대(삼국) — 고구려", ch: "최태성TV", topic: 'his_kr', grades: ['mid13','high13'], desc: "최태성 선생님의 한국사능력검정시험 기본 개념 강의. 고구려의 성장과 발전을 판서로 정리해요." },
    { id: 'yt_KcPuXtK2KNk', ytid: 'KcPuXtK2KNk', title: "[심화별개념] 03강 여러 나라의 성장", ch: "최태성TV", topic: 'his_kr', grades: ['high13'], desc: "최태성 선생님의 한능검 심화 개념 강의. 고조선과 여러 초기 국가들의 성장을 정리해요." },
    { id: 'yt_7yK4RGYFvIw', ytid: '7yK4RGYFvIw', title: "사도세자의 아들 정조는 조선을 어떻게 바꾸려 했을까?", ch: "로빈의 역사 기록", topic: 'his_kr', grades: ['mid13'], desc: "정조가 즉위 후 어떤 개혁을 펼쳤는지 5분 안에 정리하는 역사 이야기." },
    { id: 'yt_ja5Kw9B7szM', ytid: 'ja5Kw9B7szM', title: "영조는 어떻게 신하들의 싸움을 멈췄을까? — 탕평책의 진실", ch: "로빈의 역사 기록", topic: 'his_kr', grades: ['mid13'], desc: "영조가 당파 싸움을 다스리기 위해 펼친 탕평책을 짧고 명쾌하게 정리해요." },
    { id: 'yt_yLm2Dgf7I08', ytid: 'yLm2Dgf7I08', title: "조선시대에도 병역기피가 있었을까? — 조선시대 군생활", ch: "퍄퍄킴 역사", topic: 'his_kr', grades: ['mid13','high13'], desc: "조선시대 군역 제도와 병역기피를 재미있는 이야기로 풀어내는 역사 영상." },
    { id: 'yt_18zrSx3G6sg', ytid: '18zrSx3G6sg', title: "공부를 가장 싫어했던 왕", ch: "퍄퍄킴 역사", topic: 'his_kr', grades: ['mid13','high13'], desc: "조선 왕들 중 공부를 가장 싫어했던 왕은 누구였는지, 숨은 이야기를 재미있게 풀어 줘요." },
    { id: 'yt_sAiBzwBZ5Rk', ytid: 'sAiBzwBZ5Rk', title: "조선 왕들이 공주의 결혼에 집착하는 속사정", ch: "역사노트", topic: 'his_kr', grades: ['mid13','high13'], desc: "조선시대 공주의 혼인 제도와 그 배경에 숨은 왕실의 속사정을 알아봐요." },
    { id: 'yt_oh8SuaV0MR0', ytid: 'oh8SuaV0MR0', title: "[한능검 개념강의] 12강 조선2 — 세종~단종", ch: "원유철한국사TV", topic: 'his_kr', grades: ['high13'], desc: "원유철 선생님의 한국사능력검정시험 개념 강의. 세종부터 단종까지 조선 전기를 핵심만 정리해요." },
    /* 역사 · 세계사 */
    { id: 'yt_XF9Biyga_9U', ytid: 'XF9Biyga_9U', title: '시간을 달리는 세계사 — 알렉산드로스 대왕 · 한니발', ch: 'EBS 키즈', topic: 'his_world', grades: ['elem46','mid13'] },
    { id: 'yt_YndAdOyRLU8', ytid: 'YndAdOyRLU8', title: '시간을 달리는 세계사 — 카이사르 · 옥타비아누스', ch: 'EBS 키즈', topic: 'his_world', grades: ['mid13'] },
    { id: 'yt_0LsrkWDCvxg', ytid: '0LsrkWDCvxg', title: 'Alexander the Great — Crash Course World History #8', ch: 'CrashCourse', topic: 'his_world', grades: ['high13'], cc: true, sub: 'auto', desc: "Crash Course 세계사 8강. 알렉산드로스 대왕의 생애와 제국을 빠르고 유쾌하게 정리해요. 한국어 자동 번역 자막이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["마케도니아의 알렉산드로스는 20살에 왕이 되어 그리스에서 페르시아·이집트·인도까지 진출한 제국을 세웠어요.", "그는 전투에서 한 번도 지지 않았고, 정복지 곳곳에 그리스 문화와 도시를 퍼뜨렸어요.", "하지만 32살이란 젊은 나이에 세상을 떠나며 제국은 여러 장군에게 나뉘어요.", "영상은 ‘위대함’이 무엇인지—정복인지, 영향인지, 후대의 평가인지—함께 생각해 보게 해요."] },
    { id: 'yt_mP5p4QbvPtc', ytid: 'mP5p4QbvPtc', title: "The incredible history of China's terracotta warriors", ch: 'TED-Ed', topic: 'his_world', grades: ['mid13','high13'], cc: true, sub: 'official', desc: "TED-Ed. 1974년 발견된 중국 병마용(진시황릉 토용)의 역사를 소개해요. 공식 한국어 자막 트랙이 있으며 기본으로 켜집니다.", sum: ["1974년 중국 시안 근처 우물을 파던 농민들이 진시황릉을 지키는 거대한 병마용 갱도를 발견했어요.", "실물 크기의 흙 인형 병사 8천여 개가 갑옷·무기·표정까지 저마다 다르게 만들어졌어요.", "병마용은 기원전 3세기 진시황이 사후 세계를 위해 만든 무덤의 일부로, 말과 전차도 함께 묻혔어요.", "1987년 유네스코 세계유산이 되었고, 지금도 발굴과 보존 연구가 이어지고 있어요."] },
    { id: 'yt_QSey4S4ZDX0', ytid: 'QSey4S4ZDX0', title: "아테네 vs 스파르타 — 고대 그리스 도시국가 폴리스", ch: "지니스쿨 역사 GeniSchool History", topic: 'his_world', grades: ['elem46'], desc: "아테네와 스파르타의 차이를 통해 고대 그리스 도시국가를 배워요." },
    { id: 'yt_NghK953RqMo', ytid: 'NghK953RqMo', title: "진시황제의 중국 통일 — 화폐·도량형·글자 통일", ch: "지니스쿨 역사 GeniSchool History", topic: 'his_world', grades: ['elem46'], desc: "진시황제가 최초로 중국을 통일하고 나라의 기틀을 잡은 과정을 애니메이션으로 배워요." },
    { id: 'yt_Bk-RV3xtTBM', ytid: 'Bk-RV3xtTBM', title: "진격의 나폴레옹 — 프랑스 대혁명과 근대 유럽", ch: "지니스쿨 역사 GeniSchool History", topic: 'his_world', grades: ['elem46'], desc: "프랑스 대혁명과 나폴레옹이 유럽에 남긴 영향을 스토리 애니메이션으로 배워요." },
    { id: 'yt_YBX3-6vEEO8', ytid: 'YBX3-6vEEO8', title: "설민석의 세계사 리뷰 1시간 — 히틀러·프랑스 혁명·베르사유", ch: "설쌤TV", topic: 'his_world', grades: ['mid13','high13'], desc: "설민석 선생님이 세계사 핵심 사건들을 1시간으로 정리해 주는 세계사 총정리." },
    { id: 'yt_nRUCOMD34uU', ytid: 'nRUCOMD34uU', title: "중2역사 — 제1차 세계대전", ch: "빡공시대TV", topic: 'his_world', grades: ['mid13'], desc: "빡공시대 람보쌤의 중2 역사 강의. 제1차 세계대전의 원인과 전개, 결과를 정리해요." },
    { id: 'yt__hwoG3dfyBk', ytid: '_hwoG3dfyBk', title: "갈리아부터 2차대전까지 프랑스 역사 총정리", ch: "로빈의 역사 기록", topic: 'his_world', grades: ['mid13','high13'], desc: "프랑스 영화를 이해하기 위해 꼭 알아야 할 프랑스 역사를 한 번에 정리해요." },
    { id: 'yt_fJBlEPOj4Fk', ytid: 'fJBlEPOj4Fk', title: "How did they build the Great Pyramid of Giza? (기자의 대피라미드는 어떻게 지었을까?)", ch: "TED-Ed", topic: 'his_world', grades: ['mid13','high13'], cc: true, sub: 'cc', desc: "TED-Ed가 고대 이집트 기자의 대피라미드를 어떻게 쌓았는지 설명해요. 한국어 자막이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["기자의 대피라미리는 높이 약 146m, 약 230만 개의 돌 블록으로 만들어졌어요.", "건설 노동자들은 계단식 경사로와 밧줄·썰매를 이용해 돌을 운반했을 것으로 보여요.", "약 2만 명의 숙련 노동자가 농사철이 아닌 시기에 모여 일했고, 마을을 이루고 살았어요.", "정확한 목적은 무덤이지만, 건설 기술과 노동 조직은 아직도 연구 주제로 남아 있어요."] },
    { id: 'yt_ar8S6virCwM', ytid: 'ar8S6virCwM', title: "A day in the life of an ancient Athenian (고대 아테네 사람의 하루)", ch: "TED-Ed", topic: 'his_world', grades: ['mid13','high13'], cc: true, sub: 'cc', desc: "TED-Ed가 고대 아테네의 평범한 시민이 하루를 어떻게 보냈는지 따라가요. 한국어 자막이 기본으로 켜지며, 아래 한글 핵심 요약으로 내용을 확인할 수 있어요.", sum: ["고대 아테네의 시민은 아침에 집안일과 시장 일을 보고 낮에 광장(아고라)에 모여요.", "남성 시민은 민회에 참여해 투표하고, 연극·체육 경기·철학 토론을 즐겼어요.", "여성과 노예, 외국인은 시민권이 없어 정치 참여에 제한을 받았어요.", "영상은 아테네 민주주의의 특징과 그 한계를 함께 보여 줘요."] },
    { id: 'yt_NiIMOokuBcU', ytid: 'NiIMOokuBcU', title: "시간을 달리는 세계사 — 백 년 전쟁 · 잔 다르크 이야기", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "EBS 놀이터 역사 애니메이션. 백 년 전쟁과 잔 다르크의 이야기를 따라가며 중세 유럽을 배워요." },
    { id: 'yt_WBGXIEU70C0', ytid: 'WBGXIEU70C0', title: "시간을 달리는 세계사 — 칭기즈 칸 · 몽골 제국과 원나라", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "칭기즈 칸이 세운 몽골 제국과 원나라의 역사를 애니메이션으로 배워요." },
    { id: 'yt_T-clXQF1MJU', ytid: 'T-clXQF1MJU', title: "시간을 달리는 세계사 — 카노사의 굴욕 · 아비뇽 유수", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "교황과 황제의 권력 다툼인 카노사의 굴욕과 아비뇽 유수를 이야기로 배워요." },
    { id: 'yt_hIM-iCDCx3M', ytid: 'hIM-iCDCx3M', title: "시간을 달리는 세계사 — 이사벨 1세 · 콜럼버스 이야기", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "이사벨 1세와 콜럼버스의 신대륙 항해 이야기로 대항해 시대를 배워요." },
    { id: 'yt_FGWw_R5GclI', ytid: 'FGWw_R5GclI', title: "시간을 달리는 세계사 — 표트르 1세 · 대북방 전쟁", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "러시아를 근대 국가로 바꾼 표트르 1세와 대북방 전쟁 이야기를 배워요." },
    { id: 'yt_pQli50SNkhQ', ytid: 'pQli50SNkhQ', title: "시간을 달리는 세계사 — 마리아 테레지아 · 프리드리히 2세", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "오스트리아의 마리아 테레지아와 프로이센의 프리드리히 2세 이야기로 18세기 유럽을 배워요." },
    { id: 'yt_ccD8bz1NF2o', ytid: 'ccD8bz1NF2o', title: "시간을 달리는 세계사 — 장미 전쟁 · 헨리 7세와 튜더 왕조", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "장미 전쟁과 헨리 7세가 세운 튜더 왕조의 이야기를 애니메이션으로 배워요." },
    { id: 'yt_XvVY39YUcvE', ytid: 'XvVY39YUcvE', title: "시간을 달리는 세계사 — 나폴레옹 보나파르트 이야기", ch: "EBS 키즈", topic: 'his_world', grades: ['elem46','mid13'], desc: "나폴레옹 보나파르트의 생애와 유럽 정복을 애니메이션으로 배워요." },
    /* 역사 · 인물·사건 */
    { id: 'yt_mLbJJHt1wJU', ytid: 'mLbJJHt1wJU', title: '역사가 술술 — 대한 독립을 위하여! 김구', ch: 'EBS 키즈', topic: 'his_fig', grades: ['elem46'] },
    { id: 'yt_fAXfdW7NTFk', ytid: 'fAXfdW7NTFk', title: '처음 만나는 인물 한국사 — 의적 임꺽정', ch: 'KBSKids', topic: 'his_fig', grades: ['elem46'] },
    { id: 'yt_AGayUEVdUz8', ytid: 'AGayUEVdUz8', title: '처음 만나는 인물 한국사 — 장사의 신, 장보고', ch: 'KBSKids', topic: 'his_fig', grades: ['elem46'] },
    { id: 'yt_IFLIM3dj9cA', ytid: 'IFLIM3dj9cA', title: '역사가 술술 — 세종대왕, 조선의 달력을 만들다!', ch: 'EBS 키즈', topic: 'his_fig', grades: ['elem46'] },
    { id: 'yt_6wfXZIbujeo', ytid: '6wfXZIbujeo', title: "삼국 건국신화 — 알에서 태어난 왕들", ch: "지니스쿨 역사 GeniSchool History", topic: 'his_fig', grades: ['elem34','elem46'], desc: "고구려·백제·신라의 건국 이야기와 알에서 태어난 왕들의 신화를 애니메이션으로 배워요." },
    { id: 'yt_T80BKQbIMt4', ytid: 'T80BKQbIMt4', title: "비운의 소년왕 단종과 세조의 진실", ch: "설쌤TV", topic: 'his_fig', grades: ['mid13'], desc: "설민석 선생님이 계유정난과 단종·세조의 이야기를 짧고 강렬하게 들려줘요." },
    { id: 'yt_HjDbX7nsL4g', ytid: 'HjDbX7nsL4g', title: "[3월의 설쌤] 민족의 영웅 안중근 이야기", ch: "상상과 지식을 싣는 단꿈e", topic: 'his_fig', grades: ['mid13'], desc: "설쌤이 안중근 의사의 생애와 하얼빈 의거를 라이브 강의로 이야기해요." },
    { id: 'yt_7Xcp9lnQums', ytid: '7Xcp9lnQums', title: "황제가 정신이상자가 된다면? — 역사 속 최악의 폭군", ch: "퍄퍄킴 역사", topic: 'his_fig', grades: ['mid13','high13'], desc: "로마의 칼리굴라 등 역사 속 폭군들의 이야기로 통치와 권력을 돌아봐요." },
    { id: 'yt_7OlFnPwoYnE', ytid: '7OlFnPwoYnE', title: "조선의 왕자 순화군 — 살인·방화도 처벌받지 않는 법?", ch: "퍄퍄킴 역사", topic: 'his_fig', grades: ['mid13','high13'], desc: "조선 왕자 순화군의 사건을 통해 조선시대 왕족의 법과 처벌을 알아봐요." },
    { id: 'yt_ajw0jKhAuiE', ytid: 'ajw0jKhAuiE', title: "66살 할아버지에게 시집간 15살 소녀 정순왕후", ch: "역사노트", topic: 'his_fig', grades: ['mid13','high13'], desc: "영조의 계비 정순왕후의 결혼 이야기로 조선 왕실의 혼인과 정치를 살펴봐요." },
    { id: 'yt_BEwzBwKFc90', ytid: 'BEwzBwKFc90', title: "[예고] 덩이랑 쾡이랑 인물 한국사 — 세종대왕 편", ch: "EBS", topic: 'his_fig', grades: ['elem34','elem46'], desc: "EBS 역사 애니메이션 <덩이랑 쾡이랑 인물 한국사> 세종대왕 편 예고. (본편은 현재 유튜브에 전체 공개되지 않아 EBS 방송·EBS Play에서 볼 수 있어요.)" },
    /* 영어 · 챈트 */
    { id: 'yt_tVlcKp3bWH8', ytid: 'tVlcKp3bWH8', title: 'Hello! — 인사·기분 노래', ch: 'Super Simple Songs', topic: 'eng_chant', grades: ['elem13'] },
    { id: 'yt_gtc4c1JlAEM', ytid: 'gtc4c1JlAEM', title: 'The Months Chant — 12개월 챈트', ch: 'Super Simple Songs', topic: 'eng_chant', grades: ['elem13','elem46'] },
    { id: 'yt_Fw0rdSHzWFY', ytid: 'Fw0rdSHzWFY', title: 'Theme 1. Greeting — Good morning! Good bye!', ch: 'English Singsing', topic: 'eng_chant', grades: ['elem13','elem34'] },
    { id: 'yt_cs81UdOc9TU', ytid: 'cs81UdOc9TU', title: 'Theme 2. Time — What time is it?', ch: 'English Singsing', topic: 'eng_chant', grades: ['elem34'] },
    { id: 'yt_5cYMu3RTMJU', ytid: '5cYMu3RTMJU', title: 'Theme 3. Day — What day is it?', ch: 'English Singsing', topic: 'eng_chant', grades: ['elem34'] },
    { id: 'yt_334CSiKQsuM', ytid: '334CSiKQsuM', title: "If you're happy and you know it — 기분 챈트", ch: 'British Council', topic: 'eng_chant', grades: ['elem13'] },
    { id: 'yt_4jn2-Jv7DoE', ytid: '4jn2-Jv7DoE', title: 'How to tell the time — 시각 말하기', ch: 'British Council', topic: 'eng_chant', grades: ['elem34'] },
    { id: 'yt_xg4_gWt8N_Q', ytid: 'xg4_gWt8N_Q', title: "The Alphabet From A to Z — Phonics For Kids", ch: "Alphablocks", topic: 'eng_chant', grades: ['elem13'], desc: "알파블록스와 함께 A부터 Z까지 알파벳 글자와 소리를 배워요." },
    { id: 'yt_BklThKpkEpo', ytid: 'BklThKpkEpo', title: "Phonic Songs 🎵 — 알파블록스 파닉스 송 모음", ch: "Alphablocks", topic: 'eng_chant', grades: ['elem13'], desc: "알파블록스 파닉스 노래로 글자 소리를 신나게 익혀요." },
    { id: 'yt_fN1Cyr0ZK9M', ytid: 'fN1Cyr0ZK9M', title: "Hello Hello! Can You Clap Your Hands?", ch: "Super Simple Songs - Kids Songs", topic: 'eng_chant', grades: ['elem13'], desc: "슈퍼 심플 송의 인사 노래. Hello Hello와 박수·손 흔들기 동작을 영어로 배워요." },
    { id: 'yt_OBsW0vQvjcw', ytid: 'OBsW0vQvjcw', title: "Master Balancing Numbers: Higher or Lower (수 비교하며 배우는 영어)", ch: "Numberblocks", topic: 'eng_chant', grades: ['elem13','elem34'], desc: "넘버블록스와 함께 크고 작은 수를 비교하며 숫자를 영어로 익혀요." },
    { id: 'yt_hWdLhB2okqA', ytid: 'hWdLhB2okqA', title: "Peppa Pig Minisodes — Swimming with Peppa and George", ch: "Peppa Pig - Official Channel", topic: 'eng_chant', grades: ['elem13'], desc: "페파 피그 미니소. 물놀이하며 쓰는 짧은 영국식 일상 영어 표현을 들어 봐요." },
    /* 영어 · 그래머 */
    { id: 'yt_0Wrv_ZviMEc', ytid: '0Wrv_ZviMEc', title: 'The Sentence Song — 문장 만들기', ch: 'Scratch Garden', topic: 'eng_gram', grades: ['elem34'] },
    { id: 'yt_LdCOswMeXFQ', ytid: 'LdCOswMeXFQ', title: 'Punctuation Explained — 문장 부호', ch: 'Scratch Garden', topic: 'eng_gram', grades: ['elem46'] },
    { id: 'yt_xyMrLQ4ZI-4', ytid: 'xyMrLQ4ZI-4', title: 'The Prepositions Song — 전치사', ch: 'Scratch Garden', topic: 'eng_gram', grades: ['elem34','elem46'] },
    { id: 'yt_gubPH3WEurg', ytid: 'gubPH3WEurg', title: 'Contractions! — 줄임말 축약형', ch: 'Scratch Garden', topic: 'eng_gram', grades: ['elem46'] },
    { id: 'yt_9bDbIgv5ruM', ytid: '9bDbIgv5ruM', title: 'On, In, Under — 전치사 송', ch: 'Maple Leaf Learning', topic: 'eng_gram', grades: ['elem13'] },
    { id: 'yt_3JZi2oDvPs4', ytid: '3JZi2oDvPs4', title: 'Big, Big, Big — 형용사 송', ch: 'Maple Leaf Learning', topic: 'eng_gram', grades: ['elem13'] },
    { id: 'yt_1JdRn2HdAx8', ytid: '1JdRn2HdAx8', title: 'Learn Singular and Plural — 단수와 복수', ch: 'Maple Leaf Learning', topic: 'eng_gram', grades: ['elem13'] },
    { id: 'yt_du381yRR8tM', ytid: 'du381yRR8tM', title: '인칭대명사 (1인칭·2인칭·3인칭) — EBS 초목달', ch: 'EBSlang', topic: 'eng_gram', grades: ['elem46'] },
    { id: 'yt_0GyYXOqcCy8', ytid: '0GyYXOqcCy8', title: '영어문법특강 — 형용사 (EBS 초목달)', ch: 'EBSlang', topic: 'eng_gram', grades: ['elem46'] },
    { id: 'yt_LtPLd3cOn_A', ytid: 'LtPLd3cOn_A', title: 'EBS초목달 필수영문법 — be동사·일반동사', ch: 'EBSlang', topic: 'eng_gram', grades: ['elem46'] },
    { id: 'yt_xFsYrTIndhI', ytid: 'xFsYrTIndhI', title: 'Present Simple and Present Continuous — 6 Minute Grammar', ch: 'BBC Learning English', topic: 'eng_gram', grades: ['mid13','high13'] },
    { id: 'yt_ryRu8zFCKZE', ytid: 'ryRu8zFCKZE', title: 'Articles a / an / the — 6 Minute Grammar', ch: 'BBC Learning English', topic: 'eng_gram', grades: ['mid13','high13'] },
    { id: 'yt_HUXXgVElADg', ytid: 'HUXXgVElADg', title: "'Have to' and 'must' — 6 Minute Grammar", ch: 'BBC Learning English', topic: 'eng_gram', grades: ['mid13','high13'] },
    { id: 'yt_uTB5I8V9Eog', ytid: 'uTB5I8V9Eog', title: "Past simple and past continuous — 6 Minute Grammar", ch: "BBC Learning English", topic: 'eng_gram', grades: ['mid13','high13'], desc: "BBC Learning English가 과거시제(simple past)와 과거진행형(past continuous)의 차이를 6분에 정리해요." },
    { id: 'yt_3dA7P5arkyc', ytid: '3dA7P5arkyc', title: "Used to — 6 Minute Grammar", ch: "BBC Learning English", topic: 'eng_gram', grades: ['mid13','high13'], desc: "과거의 습관을 말할 때 쓰는 used to 표현을 BBC Learning English가 알려 줘요." },
    { id: 'yt_WBDX7RJJkYc', ytid: 'WBDX7RJJkYc', title: "Learn English with THE LION KING — Rafiki & Simba", ch: "Learn English With TV Series", topic: 'eng_gram', grades: ['elem46','mid13'], desc: "라이온 킹 명장면으로 실전 영어 표현과 발음을 익혀요." },
    { id: 'yt_YMjRwF8FPSg', ytid: 'YMjRwF8FPSg', title: "Learn English with Home Alone — Kevin Defends His House", ch: "Learn English With TV Series", topic: 'eng_gram', grades: ['mid13','high13'], desc: "홈 알론 명장면으로 실전에서 쓰는 영어 표현을 배워요." },
    { id: 'yt_vXp0ETWXbWo', ytid: 'vXp0ETWXbWo', title: "THE CONDITIONALS — 0, 1, 2 & 3 Conditionals", ch: "English with Lucy", topic: 'eng_gram', grades: ['high13'], desc: "English with Lucy가 영어의 4가지 가정법(0·1·2·3 Conditionals)을 한 번에 정리해요." },
    { id: 'yt_gXbz6e--R_A', ytid: 'gXbz6e--R_A', title: "If you know these 10 English grammar rules, your English is amazing!", ch: "English with Lucy", topic: 'eng_gram', grades: ['high13'], desc: "알아 두면 영어가 확 좋아지는 문법 규칙 10가지를 퀴즈와 함께 짚어요." },
    { id: 'yt_kWerqwqcNVU', ytid: 'kWerqwqcNVU', title: "올리버쌤 영어꿀팁 — Excuse me, 실례한다는 뜻만 있을까?", ch: "EBS", topic: 'eng_gram', grades: ['elem46','mid13'], desc: "한국어로 설명해 주는 올리버쌤의 영어 꿀팁. Excuse me의 다양한 쓰임을 배워요." },
    { id: 'yt_ssz3QaGjtsc', ytid: 'ssz3QaGjtsc', title: "올리버쌤 영어 꿀팁 — 영어로 잔소리하기, 진짜 원어민 표현", ch: "EBS ENGLISH", topic: 'eng_gram', grades: ['mid13','high13'], desc: "원어민이 실제로 쓰는 잔소리 표현을 올리버쌤이 한국어로 쉽게 해설해요." },
    { id: 'yt_4PW3_LErVZk', ytid: '4PW3_LErVZk', title: "Rhyming Words — Monsters Learn English", ch: "Scratch Garden", topic: 'eng_gram', grades: ['elem34'], desc: "스크래치 가든 몬스터들과 함께 라임(운이 맞는 단어)을 배워요." },
  ];

  /* ═══════════════════════════════════════════════════════════════════════
     Canvas 애니메이션 도우미
     ═══════════════════════════════════════════════════════════════════════ */
  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function ease(u) { u = clamp01(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function pop(u) { u = clamp01(u); return 1 - Math.pow(1 - u, 3); }
  function seg(u, a, b) { return clamp01((u - a) / (b - a)); }

  function T(c, s, x, y, size, color, weight, align) {
    c.save();
    c.font = (weight || 800) + ' ' + size + 'px ' + FONT;
    c.fillStyle = color || '#1c2532';
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.fillText(String(s), x, y);
    c.restore();
  }
  function E(c, e, x, y, size, rot) {
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.font = (size || 40) + 'px ' + EMOJI_FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(e, 0, 0);
    c.restore();
  }
  function RR(c, x, y, w, h, r, fill, stroke, lw) {
    r = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else {
      c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
    }
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function BG(c, a, b) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function CI(c, x, y, r, fill, stroke, lw) {
    c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function LN(c, x1, y1, x2, y2, color, lw, dash) {
    c.save(); c.beginPath(); if (dash) c.setLineDash(dash);
    c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = color || '#94a3b8'; c.lineWidth = lw || 2; c.lineCap = 'round'; c.stroke(); c.restore();
  }
  function AR(c, x1, y1, x2, y2, color, lw) {
    color = color || '#64748b'; lw = lw || 3;
    LN(c, x1, y1, x2, y2, color, lw);
    var a = Math.atan2(y2 - y1, x2 - x1), s = 11 + lw;
    c.beginPath(); c.moveTo(x2, y2);
    c.lineTo(x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45));
    c.lineTo(x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45));
    c.closePath(); c.fillStyle = color; c.fill();
  }
  function tag(c, text, x, y, bg, fg, size) {
    size = size || 18;
    c.save(); c.font = '800 ' + size + 'px ' + FONT;
    var w = c.measureText(String(text)).width + 26, h = size + 16;
    RR(c, x - w / 2, y - h / 2, w, h, h / 2, bg || '#5b6ff0');
    T(c, text, x, y + 1, size, fg || '#fff', 800);
    c.restore();
  }
  function topBar(c, label, accent) {
    RR(c, 0, 0, W, 46, 0, 'rgba(255,255,255,.72)');
    CI(c, 30, 23, 7, accent || '#5b6ff0');
    T(c, label, 46, 24, 18, '#475569', 800, 'left');
    T(c, '공부 아지트 자체 제작', W - 24, 24, 14, '#8592ab', 700, 'right');
  }
  function capBar(c, text) {
    RR(c, 24, H - 70, W - 48, 48, 16, 'rgba(255,255,255,.88)', '#ffffff', 1);
    T(c, text, W / 2, H - 45, 21, '#334155', 800);
  }
  function wrapText(c, text, x, y, size, color, weight, maxW, lh, align) {
    c.save();
    c.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    c.fillStyle = color || '#334155';
    c.textAlign = align || 'left';
    c.textBaseline = 'middle';
    String(text).split('\n').forEach(function (para) {
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var test = line + para[i];
        if (c.measureText(test).width > maxW && line) {
          c.fillText(line, x, y); y += lh; line = para[i];
        } else line = test;
      }
      if (line) { c.fillText(line, x, y); y += lh; }
    });
    c.restore();
    return y;
  }
  function beaker(c, x, y, w, h, level, color) {
    RR(c, x, y, w, h, 16, 'rgba(255,255,255,.55)', '#93b4e8', 4);
    var wh = (h - 12) * level;
    if (wh > 0) {
      c.save();
      RR(c, x + 6, y + 6 + (h - 12 - wh), w - 12, wh, 10, color || 'rgba(96,165,250,.55)');
      c.restore();
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     공용 장면 만들기
     ═══════════════════════════════════════════════════════════════════════ */
  function titleScene(emoji, title, sub, opts) {
    opts = opts || {};
    var dur = opts.dur || 6;
    return {
      dur: dur, title: title, say: opts.say || (title + '. ' + sub),
      draw: function (c, u, t) {
        BG(c, opts.c1 || '#eef4ff', opts.c2 || '#f7efff');
        if (opts.dark) {
          RR(c, 0, 0, W, 46, 0, 'rgba(15,23,42,.55)');
          CI(c, 30, 23, 7, opts.accent || '#fbbf24'); T(c, title, 46, 24, 18, '#e2e8f0', 800, 'left');
          T(c, '공부 아지트 자체 제작', W - 24, 24, 14, '#94a3b8', 700, 'right');
          for (var k = 0; k < 46; k++) { var sx = (k * 137) % W, sy = 60 + (k * 89) % (H - 80); c.save(); c.globalAlpha = (0.35 + 0.35 * Math.sin(t * 2 + k)) * 0.8 + 0.2; CI(c, sx, sy, (k % 3) ? 1.3 : 2.2, '#e0e7ff'); c.restore(); }
          CI(c, 110, 110, 120, 'rgba(255,255,255,.05)'); CI(c, 870, 470, 150, 'rgba(251,191,36,.07)');
          var scd = 0.86 + 0.14 * pop(u * 4);
          c.save(); c.translate(W / 2, 176); c.scale(scd, scd);
          E(c, emoji, 0, Math.sin(t * 2.2) * 8, 116);
          c.restore();
          T(c, title, W / 2, 322, 50, '#f5f3ff', 900);
          T(c, sub, W / 2, 392, 25, '#c7d2fe', 800);
          for (var j = 0; j < 3; j++) CI(c, W / 2 - 30 + j * 30, 452, 7, opts.accent || '#fbbf24');
          return;
        }
        CI(c, 92, 96, 150, 'rgba(255,255,255,.5)');
        CI(c, 886, 468, 180, 'rgba(255,255,255,.42)');
        var sc = 0.86 + 0.14 * pop(u * 4);
        c.save(); c.translate(W / 2, 168); c.scale(sc, sc);
        E(c, emoji, 0, Math.sin(t * 2.2) * 8, 118);
        c.restore();
        T(c, title, W / 2, 318, 54, '#1e2a4a', 900);
        T(c, sub, W / 2, 390, 25, '#5b6b8c', 800);
        for (var i = 0; i < 3; i++) CI(c, W / 2 - 30 + i * 30, 450, 7, opts.accent || '#9db0ff');
      }
    };
  }
  function outroScene(lines, opts) {
    opts = opts || {};
    return {
      dur: opts.dur || 6.4, title: '정리',
      say: opts.say || ('오늘 배운 것을 정리해 볼까요? ' + lines.join('. ') + '. 정말 잘했어요!'),
      draw: function (c, u) {
        BG(c, '#eefaf3', '#e8f1ff');
        T(c, '🎉 오늘 배운 것 정리', W / 2, 76, 36, '#14532d', 900);
        lines.forEach(function (s, i) {
          var a = pop(clamp01((u - i * 0.14) * 3));
          if (a <= 0) return;
          var y = 148 + i * 70;
          c.save(); c.globalAlpha = a;
          RR(c, 80, y, 800, 56, 16, 'rgba(255,255,255,.92)', '#cde7d8', 2);
          CI(c, 116, y + 28, 15, '#34b37e'); T(c, '✓', 116, y + 29, 20, '#fff', 900);
          T(c, s, 148, y + 29, 22, '#1f3b4d', 800, 'left');
          c.restore();
        });
      }
    };
  }

  /* 역사 — 연표 따라가기 영상 */
  function timelineVideo(meta, items) {
    var accent = meta.accent || '#5b6ff0';
    var scenes = [titleScene(meta.emoji, meta.title, meta.sub, { dur: 6, c1: meta.c1, c2: meta.c2, accent: accent, say: meta.sayIntro })];
    items.forEach(function (it, idx) {
      scenes.push({
        dur: it.dur || 7.2, title: it.name,
        say: it.say || (it.year + '. ' + it.name + '. ' + (it.desc || '').replace(/\n/g, ' ')),
        draw: function (c, u, t) {
          BG(c, meta.c1, meta.c2);
          topBar(c, meta.title, accent);
          var n = items.length, x0 = 96, x1 = W - 96, ty = 474;
          LN(c, x0, ty, x1, ty, '#cfd8ec', 6);
          for (var i = 0; i < n; i++) {
            var px = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1));
            var active = i === idx, done = i < idx;
            CI(c, px, ty, active ? 12 : 7, active ? accent : (done ? '#9bb0ff' : '#dfe6f5'));
            T(c, items[i].short || items[i].year, px, ty + 27, 13, active ? '#1e2a4a' : '#7b88a1', active ? 800 : 600);
          }
          var curX = x0 + (x1 - x0) * (n === 1 ? 0.5 : idx / (n - 1));
          CI(c, curX, ty, 17, null, accent, 3);
          var a = pop(clamp01(u * 4));
          c.save(); c.globalAlpha = 0.15 + 0.85 * a; c.translate(0, (1 - a) * 18);
          RR(c, 72, 76, W - 144, 330, 28, 'rgba(255,255,255,.95)', '#ffffff', 2);
          E(c, it.emoji || '⭐', 190, 242, 118, Math.sin(t * 1.8) * 0.06);
          RR(c, 314, 112, 240, 46, 23, accent);
          T(c, it.year, 434, 136, 22, '#fff', 900);
          T(c, it.name, 314, 202, 38, '#1e2a4a', 900, 'left');
          wrapText(c, it.desc || '', 314, 256, 22, '#44546d', 700, 540, 34);
          c.restore();
        }
      });
    });
    scenes.push(outroScene(meta.outro, { dur: 6, say: meta.sayOutro }));
    return { id: meta.id, title: meta.title, topic: meta.topic, grades: meta.grades, desc: meta.desc, emoji: meta.emoji, c1: meta.c1, c2: meta.c2, scenes: scenes, lang: 'ko-KR' };
  }

  /* 영어 — 따라 부르는 챈트 영상 */
  function chantVideo(meta, lines) {
    var accent = meta.accent || '#7c5cff';
    var scenes = [titleScene(meta.emoji, meta.title, meta.sub, { dur: 5.2, c1: meta.c1, c2: meta.c2, accent: accent, say: meta.sayIntro })];
    lines.forEach(function (ln, idx) {
      scenes.push({
        dur: ln.dur || 5.2, title: ln.en, lang: 'en-US',
        say: ln.say || (ln.en + '. ' + ln.ko),
        draw: function (c, u, t) {
          BG(c, meta.c1, meta.c2);
          topBar(c, meta.title, accent);
          var beat = Math.abs(Math.sin(t * Math.PI * 2));  /* 1초에 두 번(0.5초 비트) */
          for (var i = 0; i < lines.length; i++) CI(c, W / 2 - (lines.length - 1) * 15 + i * 30, 110, i === idx ? 9 : 5, i === idx ? accent : '#d8e0f0');
          E(c, ln.emoji || '🎵', 200, 236 - beat * 20, 96, Math.sin(t * 2) * 0.08);
          var sc = 1 + 0.04 * beat;
          c.save(); c.translate(W / 2 + 60, 218); c.scale(sc, sc);
          T(c, ln.en, 0, 0, ln.en.length > 16 ? 52 : 66, '#1e2a4a', 900);
          c.restore();
          T(c, ln.ko, W / 2 + 60, 312, 34, accent, 900);
          RR(c, W / 2 - 110, 372, 340, 10, 5, '#e2e8f5');
          RR(c, W / 2 - 110, 372, 340 * clamp01(u), 10, 5, accent);
          if (ln.extra) T(c, ln.extra, W / 2 + 60, 428, 24, '#5b6b8c', 800);
          /* 박수 리듬 점 */
          CI(c, 850, 236 - beat * 12, 14 + beat * 4, 'rgba(124,92,255,.25)');
          E(c, '👏', 850, 236 - beat * 12, 34);
        }
      });
    });
    scenes.push(outroScene(meta.outro, { dur: 5.4, say: meta.sayOutro }));
    return { id: meta.id, title: meta.title, topic: meta.topic, grades: meta.grades, desc: meta.desc, emoji: meta.emoji, c1: meta.c1, c2: meta.c2, scenes: scenes, chant: true, lang: 'en-US' };
  }

  /* ═══════════════════════════════════════════════════════════════════════
     자체 제작 학습 영상 15편
     ═══════════════════════════════════════════════════════════════════════ */

  /* ① 물의 상태 변화 (과학·실험) */
  function videoWaterState() {
    var c1 = '#e8f3ff', c2 = '#eefaff', accent = '#2f7cf6';
    function solidGrid(c, cx, cy, s, t) {
      for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
        var jx = Math.sin(t * 9 + i * 2 + j) * 1.4, jy = Math.cos(t * 8 + i + j * 2) * 1.4;
        CI(c, cx - s * 1.5 + i * s + jx, cy - s * 1.5 + j * s + jy, 8, '#7cc4ff');
      }
    }
    return {
      id: 'sv_water_state', title: '물의 상태 변화 실험실 — 얼음·물·수증기', topic: 'sci_exp', grades: ['elem46'],
      desc: '얼음(고체)이 물(액체), 수증기(기체)로 변하는 모습을 분자 움직임과 함께 관찰해요.', emoji: '🧊', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🧊', '물의 상태 변화', '얼음 · 물 · 수증기로 변신!', { c1: c1, c2: c2, accent: accent, say: '물은 얼음, 물, 수증기로 모습을 바꿔요. 물의 상태 변화를 함께 실험해 볼까요?' }),
        { dur: 8, title: '고체 — 얼음', say: '고체인 얼음은 모양과 부피가 일정해요. 분자들이 제자리에 단단하게 모여 있어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '물의 상태 변화', accent);
          beaker(c, 290, 120, 260, 330, 0.82, 'rgba(147,197,253,.35)');
          E(c, '🧊', 420, 300 - Math.sin(t * 2) * 5, 120);
          solidGrid(c, 420, 296, 24, t);
          E(c, '❄️', 220, 150, 54);
          tag(c, '고체', 660, 170, accent, '#fff', 24);
          T(c, '모양과 부피가 일정!', 660, 232, 26, '#1e2a4a', 900);
          T(c, '분자가 제자리에 빽빽하게', 660, 284, 20, '#5b6b8c', 800);
          capBar(c, '얼음은 고체 — 분자가 거의 움직이지 않아요');
        } },
        { dur: 8.4, title: '액체 — 물', say: '열을 받으면 얼음이 녹아 액체인 물이 돼요. 액체는 모양은 변해도 부피는 그대로예요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '물의 상태 변화', accent);
          beaker(c, 290, 120, 260, 330, 0.82, 'rgba(96,165,250,.55)');
          var melt = 1 - clamp01(u * 1.4);
          if (melt > 0.02) { c.save(); c.globalAlpha = melt; E(c, '🧊', 420, 380 - melt * 40, 90); c.restore(); }
          for (var i = 0; i < 22; i++) {
            var px = 330 + ((i * 53) % 180) + Math.sin(t * 2.2 + i) * 14;
            var py = 250 + ((i * 37) % 150) + Math.cos(t * 1.8 + i * 3) * 12;
            CI(c, px, py, 7, '#3b82f6');
          }
          E(c, '🔥', 220, 400, 58);
          tag(c, '액체', 660, 170, '#2f7cf6', '#fff', 24);
          T(c, '모양은 변해도', 660, 232, 26, '#1e2a4a', 900);
          T(c, '부피는 그대로!', 660, 284, 26, '#1e2a4a', 900);
          capBar(c, '액체 — 분자가 자유롭게 미끄러져요');
        } },
        { dur: 8.4, title: '기체 — 수증기', say: '물을 계속 데우면 수증기가 돼요. 수증기는 눈에 보이지 않고 공기 속으로 넓게 퍼져요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '물의 상태 변화', accent);
          RR(c, 140, 130, 520, 320, 22, 'rgba(255,255,255,.5)', '#a5c7f5', 3);
          beaker(c, 200, 300, 170, 140, 0.55, 'rgba(96,165,250,.5)');
          E(c, '🔥', 285, 452 - Math.sin(t * 8) * 4, 46);
          for (var i = 0; i < 30; i++) {
            var sx = 215 + (i * 29) % 440, sy = 390 - ((t * (40 + (i % 5) * 12) + i * 47) % 250);
            CI(c, sx + Math.sin(t * 2 + i) * 12, sy, 5 + (i % 3), 'rgba(125,190,255,.75)');
          }
          tag(c, '기체', 770, 170, '#0ea5e9', '#fff', 24);
          T(c, '눈에 안 보이고', 770, 232, 26, '#1e2a4a', 900);
          T(c, '넓게 퍼져요!', 770, 284, 26, '#1e2a4a', 900);
          capBar(c, '기체 — 분자가 사방으로 자유롭게 날아요');
        } },
        { dur: 8.6, title: '상태 변화의 이름', say: '얼음이 물이 되는 것을 융해, 물이 수증기가 되는 것을 증발, 반대는 응고와 응결이라고 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '상태 변화의 이름', accent);
          var boxes = [{ x: 110, e: '🧊', n: '고체', s: '얼음' }, { x: 395, e: '💧', n: '액체', s: '물' }, { x: 680, e: '☁️', n: '기체', s: '수증기' }];
          boxes.forEach(function (b, i) {
            var a = pop(clamp01((u - i * 0.15) * 4));
            if (a <= 0) return;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 16);
            RR(c, b.x, 150, 170, 190, 24, 'rgba(255,255,255,.95)', '#b9d4f7', 2);
            E(c, b.e, b.x + 85, 215, 70); T(c, b.n, b.x + 85, 283, 26, '#1e2a4a', 900); T(c, b.s, b.x + 85, 315, 18, '#5b6b8c', 800);
            c.restore();
          });
          var p1 = seg(u, 0.18, 0.36), p2 = seg(u, 0.42, 0.60);
          if (p1 > 0) { AR(c, 285, 210, 285 + 105 * p1, 210, '#2f7cf6', 4); T(c, '융해', 338, 190, 20, '#2f7cf6', 900); }
          if (p2 > 0) { AR(c, 570, 210, 570 + 105 * p2, 210, '#0ea5e9', 4); T(c, '증발', 622, 190, 20, '#0ea5e9', 900); }
          if (u > 0.45) { AR(c, 675, 290, 570, 290, '#f59e0b', 3); T(c, '응결', 622, 314, 20, '#d97706', 900); }
          if (u > 0.55) { AR(c, 390, 290, 285, 290, '#f59e0b', 3); T(c, '응고', 338, 314, 20, '#d97706', 900); }
          capBar(c, '융해 · 증발 · 응결 · 응고 — 방향이 다르면 이름도 달라요');
        } },
        outroScene(['고체: 모양·부피 일정 (얼음)', '액체: 모양은 변해요 (물)', '기체: 눈에 안 보여요 (수증기)'], { say: '고체는 모양과 부피가 일정하고, 액체는 모양이 변하며, 기체는 눈에 보이지 않아요. 오늘 실험 정말 잘했어요!' })
      ]
    };
  }

  /* ② 용해와 용액 (과학·실험) */
  function videoSolution() {
    var c1 = '#eef7ff', c2 = '#f5f0ff', accent = '#7c5cff';
    return {
      id: 'sv_solution', title: '용해와 용액 — 설탕은 물에 어디로 갔을까?', topic: 'sci_exp', grades: ['elem56', 'elem46'],
      desc: '설탕이 물에 녹는 용해 현상과 용질·용매·용액, 따뜻한 물과 차가운 물의 차이를 실험해요.', emoji: '🥄', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🥄', '용해와 용액', '설탕은 물에 어디로 갔을까?', { c1: c1, c2: c2, accent: accent, say: '설탕을 물에 넣으면 어떻게 될까요? 용해와 용액에 대해 함께 실험해 봐요.' }),
        { dur: 8.4, title: '설탕이 사라진다?', say: '설탕을 물에 넣고 저으면 설탕 알갱이가 눈에 보이지 않게 되는데, 이 현상을 용해라고 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          beaker(c, 330, 130, 300, 320, 0.78, 'rgba(147,197,253,.45)');
          var drop = ease(seg(u, 0.02, 0.3));
          var sy = 90 + drop * 220;
          if (u < 0.34) E(c, '🧂', 480, sy, 48);
          var spread = clamp01(seg(u, 0.3, 0.95));
          for (var i = 0; i < 28; i++) {
            var ang = i * 0.9 + t * 0.8, rad = 20 + spread * (50 + (i % 5) * 16);
            var px = 480 + Math.cos(ang + i) * rad * 0.9, py = 300 + Math.sin(ang + i * 2) * rad * 0.65;
            CI(c, px, py, 4, 'rgba(255,255,255,.95)');
          }
          E(c, '🥄', 690 + Math.sin(t * 3) * 10, 260 + Math.cos(t * 3) * 8, 66, -0.4);
          capBar(c, '설탕이 눈에 보이지 않게 사라져요 — 이게 용해!');
        } },
        { dur: 8.8, title: '용질 · 용매 · 용액', say: '녹는 물질인 설탕은 용질, 녹이는 물질인 물은 용매, 둘이 녹아 만들어진 설탕물은 용액이라고 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          var cards = [{ e: '🧂', n: '용질', d: '녹는 물질 (설탕)', x: 80, col: '#f59e0b' }, { e: '💧', n: '용매', d: '녹이는 물질 (물)', x: 355, col: '#3b82f6' }, { e: '🥛', n: '용액', d: '녹아서 만들어진 것 (설탕물)', x: 630, col: accent }];
          cards.forEach(function (cd, i) {
            var a = pop(clamp01((u - i * 0.18) * 4));
            if (a <= 0) return;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 18);
            RR(c, cd.x, 130, 250, 290, 24, 'rgba(255,255,255,.96)', '#d9d6ff', 2);
            E(c, cd.e, cd.x + 125, 215, 76);
            RR(c, cd.x + 70, 272, 110, 40, 20, cd.col); T(c, cd.n, cd.x + 125, 293, 22, '#fff', 900);
            wrapText(c, cd.d, cd.x + 125, 346, 19, '#4b5a72', 800, 210, 28, 'center');
            c.restore();
          });
          capBar(c, '용질 + 용매 = 용액');
        } },
        { dur: 9, title: '따뜻한 물 vs 차가운 물', say: '따뜻한 물에서는 입자들이 더 활발하게 움직여서 설탕이 더 빨리 녹아요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          [[210, '🔥 뜨거운 물', '#f97316', 1.6], [560, '❄️ 차가운 물', '#3b82f6', 0.55]].forEach(function (b, bi) {
            beaker(c, b[0], 130, 220, 270, 0.78, bi === 0 ? 'rgba(251,146,60,.28)' : 'rgba(147,197,253,.4)');
            E(c, bi === 0 ? '🔥' : '❄️', b[0] + 110, 275, 46);
            var dissolve = clamp01((u * 1.15 - bi * 0.08) * b[3] * 0.9);
            for (var i = 0; i < 24; i++) {
              if (i / 24 > dissolve) continue;
              var px = b[0] + 30 + ((i * 53) % 160) + Math.sin(t * (bi === 0 ? 4 : 1.2) + i) * 16;
              var py = 220 + ((i * 41) % 140) + Math.cos(t * (bi === 0 ? 3 : 1) + i * 2) * 14;
              CI(c, px, py, 5, '#fff');
            }
            T(c, b[1], b[0] + 110, 440, 24, bi === 0 ? '#c2410c' : '#1d4ed8', 900);
            RR(c, b[0] + 10, 462, 200, 10, 5, '#e2e8f5'); RR(c, b[0] + 10, 462, 200 * dissolve, 10, 5, bi === 0 ? '#f97316' : '#60a5fa');
          });
          capBar(c, '따뜻할수록 입자가 활발 → 더 빨리 녹아요');
        } },
        { dur: 8.2, title: '용해도', say: '용해도는 물 100그램에 녹을 수 있는 용질의 최대 양이에요. 한계를 넘으면 녹지 않고 가라앉아요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          beaker(c, 300, 120, 280, 310, 0.8, 'rgba(147,197,253,.45)');
          E(c, '🧂', 360, 220, 40); E(c, '🧂', 470, 260, 36); E(c, '🧂', 420, 330, 34);
          var pile = pop(clamp01(u * 2.2));
          c.save(); c.globalAlpha = pile;
          RR(c, 330, 380, 220, 36 * pile + 8, 12, '#f8fafc', '#cbd5e1', 2);
          T(c, '녹지 않고 가라앉은 설탕', 440, 418, 16, '#64748b', 800);
          c.restore();
          tag(c, '용해도', 700, 160, accent, '#fff', 22);
          T(c, '물 100g에 녹는', 700, 222, 23, '#1e2a4a', 900);
          T(c, '최대 양', 700, 258, 23, '#1e2a4a', 900);
          capBar(c, '용해도 한계를 넘으면 더 이상 녹지 않아요');
        } },
        outroScene(['설탕은 물에 녹아요 (용해)', '녹는 물질 = 용질, 녹이는 물질 = 용매', '따뜻한 물이 더 빨리 녹여요'], { say: '설탕은 물에 녹고, 녹는 물질은 용질, 녹이는 물질은 용매, 결과는 용액이에요. 따뜻한 물에서 더 빨리 녹는다는 것도 기억해요!' })
      ]
    };
  }

  /* ③ 물의 순환 (과학·자연) */
  function videoWaterCycle() {
    var c1 = '#e6f4ff', c2 = '#eafaf3', accent = '#1e88e5';
    function sceneBase(c, title, accent2) { BG(c, c1, c2); topBar(c, title || '물의 순환', accent2 || accent); }
    function landscape(c, seaLvl) {
      /* 하늘 */
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 46, W, H - 46);
      /* 산 */
      c.beginPath(); c.moveTo(560, 400); c.lineTo(700, 200); c.lineTo(790, 330); c.lineTo(850, 250); c.lineTo(920, 400); c.closePath();
      c.fillStyle = '#a7c7a1'; c.fill();
      c.beginPath(); c.moveTo(660, 258); c.lineTo(700, 200); c.lineTo(740, 258); c.closePath(); c.fillStyle = '#f8fafc'; c.fill();
      /* 바다 */
      c.fillStyle = '#60a5fa'; c.fillRect(0, seaLvl || 410, 560, H - (seaLvl || 410));
      c.fillStyle = 'rgba(255,255,255,.25)';
      for (var i = 0; i < 5; i++) { c.beginPath(); c.ellipse(70 + i * 110, (seaLvl || 410) + 32 + (i % 2) * 26, 48, 7, 0, 0, Math.PI * 2); c.fill(); }
      /* 땅 */
      c.beginPath(); c.moveTo(520, 420); c.lineTo(560, 400); c.lineTo(920, 400); c.lineTo(960, 540); c.lineTo(500, 540); c.closePath(); c.fillStyle = '#cfe7b8'; c.fill();
    }
    return {
      id: 'sv_water_cycle', title: '물의 순환 — 바다에서 하늘을 거쳐 다시 바다로', topic: 'sci_nat', grades: ['elem34', 'elem46'],
      desc: '증발 → 응결 → 강수 → 지표 유출까지, 물이 끊임없이 돌아오는 순환을 따라가요.', emoji: '🌧️', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🌧️', '물의 순환', '바다에서 하늘을 거쳐 다시 바다로', { c1: c1, c2: c2, accent: accent, say: '비는 어디에서 오고, 바닷물은 왜 줄어들지 않을까요? 물의 순환을 함께 따라가 봐요.' }),
        { dur: 8.6, title: '① 증발', say: '해가 바다를 데우면 물이 수증기로 바뀌어 하늘로 올라가요. 이것을 증발이라고 해요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          E(c, '☀️', 130, 140, 84, Math.sin(t) * 0.1);
          for (var i = 0; i < 3; i++) { var a = 0.4 + 0.2 * Math.sin(t * 2 + i); c.save(); c.globalAlpha = a; LN(c, 190, 150 + i * 10, 300 + i * 20, 220 + i * 20, '#fbbf24', 4, [10, 8]); c.restore(); }
          for (var k = 0; k < 22; k++) {
            var cyc = ((t * 0.28 + k * 0.045) % 1);
            var px = 60 + (k * 37) % 420, py = 400 - cyc * 230;
            c.save(); c.globalAlpha = 0.25 + 0.7 * Math.sin(cyc * Math.PI);
            AR(c, px, py + 30, px + Math.sin(t + k) * 8, py, '#7dd3fc', 3); c.restore();
          }
          tag(c, '증발', 300, 110, accent, '#fff', 26);
          T(c, '물 → 수증기 ☁️', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '① 해가 데워서 물이 수증기로 — 증발!');
        } },
        { dur: 8.4, title: '② 응결', say: '올라간 수증기가 높은 곳에서 차가워지면 작은 물방울로 모여 구름이 돼요. 이것을 응결이라고 해요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          var grow = ease(clamp01(u * 1.3));
          c.save(); c.globalAlpha = 0.95;
          CI(c, 520, 170, 50 * grow, '#ffffff'); CI(c, 580, 150, 62 * grow, '#ffffff'); CI(c, 650, 170, 50 * grow, '#ffffff'); CI(c, 590, 195, 46 * grow, '#f8fafc');
          c.restore();
          for (var k = 0; k < 16; k++) { var cyc = ((t * 0.22 + k * 0.06) % 1); var px = 470 + (k * 41) % 220; CI(c, px, 400 - cyc * 200, 4, 'rgba(125,211,252,.9)'); }
          tag(c, '응결', 300, 110, '#0ea5e9', '#fff', 26);
          T(c, '수증기 → 작은 물방울', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '② 차가워진 수증기가 모여 구름으로 — 응결!');
        } },
        { dur: 8.6, title: '③ 강수', say: '구름 속 물방울이 무거워지면 비나 눈이 되어 내려와요. 이것을 강수라고 해요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          CI(c, 520, 150, 54, '#ffffff'); CI(c, 585, 130, 66, '#ffffff'); CI(c, 655, 150, 54, '#ffffff'); CI(c, 590, 176, 48, '#eef6ff');
          for (var k = 0; k < 34; k++) {
            var cyc = ((t * 0.75 + (k * 0.077) % 1) % 1);
            var px = 455 + (k * 43) % 250, py = 190 + cyc * 235;
            c.save(); c.globalAlpha = 0.85 * (1 - cyc * 0.4);
            if (px > 690 && cyc > 0.55) E(c, '❄️', px, py, 20);
            else LN(c, px, py, px - 4, py + 18, '#3b82f6', 4);
            c.restore();
          }
          tag(c, '강수', 300, 110, '#2563eb', '#fff', 26);
          T(c, '구름 → 비 · 눈 🌧️', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '③ 무거워진 물방울이 비·눈으로 — 강수!');
        } },
        { dur: 8.6, title: '④ 지표 유출', say: '산과 땅에 내린 물은 개울과 강을 따라 다시 바다로 흘러가요. 물은 이렇게 계속 돌고 돌아요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          /* 강 */
          c.save(); c.beginPath(); c.moveTo(700, 300); c.bezierCurveTo(640, 360, 600, 400, 540, 432); c.lineTo(500, 448); c.strokeStyle = '#3b82f6'; c.lineWidth = 16; c.lineCap = 'round'; c.stroke(); c.restore();
          var flow = (t * 0.8) % 1;
          AR(c, 640, 356, 590 + flow * 30, 414, '#1d4ed8', 4);
          AR(c, 520, 446, 300, 470, '#60a5fa', 4);
          tag(c, '지표 유출', 300, 110, '#0891b2', '#fff', 26);
          T(c, '산 → 개울 → 강 → 바다', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '④ 땅에 내린 물은 강을 따라 다시 바다로!');
        } },
        outroScene(['증발 → 응결 → 강수 → 지표 유출', '물은 늘지도 줄지도 않고 계속 돌아요', '순환 덕분에 우리는 늘 물을 만나요'], { say: '증발, 응결, 강수, 지표 유출. 물은 늘지도 줄지도 않고 계속 돌고 돌아요. 정말 멋진 순환이죠?' })
      ]
    };
  }

  /* ④ 계절이 생기는 까닭 (과학·자연) */
  function videoSeasons() {
    var c1 = '#eef3ff', c2 = '#fdf2e9', accent = '#f0803c';
    function earth(c, x, y, r, tilt, t) {
      c.save(); c.translate(x, y); c.rotate(tilt);
      CI(c, 0, 0, r, '#3b82f6');
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
      /* 대륙 느낌 */
      CI(c, -r * 0.35, -r * 0.2, r * 0.42, '#4ade80'); CI(c, r * 0.4, r * 0.25, r * 0.36, '#34d399'); CI(c, r * 0.15, -r * 0.5, r * 0.22, '#22c55e');
      c.restore();
      LN(c, 0, -r - 18, 0, r + 18, '#b45309', 4);
      CI(c, 0, -r, r * 0.22, '#ef4444'); T(c, '북', 0, -r - 28, 15, '#b45309', 900);
      CI(c, 0, r, r * 0.18, '#fef3c7');
      c.restore();
    }
    return {
      id: 'sv_seasons', title: '계절은 왜 생길까? — 기울어진 지구의 비밀', topic: 'sci_nat', grades: ['elem46'],
      desc: '지구 자전축이 기울어진 채 태양을 돌기 때문에 여름과 겨울의 햇빛 세기가 달라져요.', emoji: '🌍', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🌍', '계절은 왜 생길까?', '기울어진 지구의 비밀', { c1: c1, c2: c2, accent: accent, say: '여름에는 덥고 겨울에는 추운 이유가 뭘까요? 기울어진 지구의 비밀을 함께 살펴봐요.' }),
        { dur: 8.2, title: '지구는 햇빛을 받아요', say: '지구는 태양 빛을 받아요. 그런데 지구는 똑바로 서 있지 않고 조금 기울어져 있어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          E(c, '☀️', 180, 270, 150, t * 0.2);
          for (var i = 0; i < 5; i++) LN(c, 270, 220 + i * 26, 480, 220 + i * 26, '#fbbf24', 3);
          earth(c, 680, 270, 110, -23.5 * Math.PI / 180, t);
          capBar(c, '태양 빛이 지구를 비춰요');
        } },
        { dur: 8.4, title: '자전축이 23.5° 기울어져 있어요', say: '지구의 자전축은 약 23.5도 기울어진 채 태양 주위를 돌아요. 이 기울기가 계절을 만드는 열쇠예요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          earth(c, 480, 280, 140, -23.5 * Math.PI / 180, t);
          AR(c, 690, 150, 610, 150, '#b45309', 4);
          T(c, '자전축', 760, 130, 22, '#b45309', 900);
          tag(c, '23.5° 기울어짐', 480, 480, accent, '#fff', 24);
          capBar(c, '지구는 떡 이렇게 기울어진 채 돌아요');
        } },
        { dur: 8.6, title: '여름 — 햇빛이 더 곧게', say: '여름에는 우리나라가 태양 쪽으로 기울어져 햇빛이 더 곧게 들어와요. 그래서 더 뜨거워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          E(c, '☀️', 140, 250, 120, t * 0.2);
          for (var i = 0; i < 4; i++) LN(c, 220, 230 + i * 14, 600, 170 + i * 30, '#fbbf24', 3);
          earth(c, 680, 260, 110, -23.5 * Math.PI / 180, t);
          E(c, '🇰🇷', 640, 215 + Math.sin(t * 2) * 4, 34);
          for (var k = 0; k < 13; k++) CI(c, 560 + (k * 29) % 130, 380 + (k % 3) * 18, 3, '#fbbf24');
          tag(c, '여름', 480, 428, '#f97316', '#fff', 26);
          capBar(c, '여름 — 햇빛이 곧게 들어와 더워요 ☀️');
        } },
        { dur: 8.6, title: '겨울 — 햇빛이 비스듬히', say: '겨울에는 우리나라가 태양 반대쪽으로 기울어져 햇빛이 비스듬하게 들어와요. 그래서 추워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          E(c, '☀️', 140, 250, 120, t * 0.2);
          for (var i = 0; i < 4; i++) LN(c, 220, 250 - i * 16, 600, 300 + i * 18, '#fbbf24', 3);
          earth(c, 680, 260, 110, 23.5 * Math.PI / 180, t);
          E(c, '❄️', 640, 330 + Math.sin(t * 2) * 4, 30);
          tag(c, '겨울', 480, 428, '#3b82f6', '#fff', 26);
          capBar(c, '겨울 — 햇빛이 비스듬해 추워요 ❄️');
        } },
        outroScene(['지구는 23.5° 기울어진 채 공전해요', '햇빛이 곧게 오면 여름, 비스듬하면 겨울', '그래서 계절이 생겨요!'], { say: '지구가 기울어진 채 태양 주위를 돌기 때문에 햇빛이 들어오는 각도가 달라지고, 그래서 여름과 겨울 같은 계절이 생겨요!' })
      ]
    };
  }

  /* ⑤ 식물의 한살이 (과학·생물) */
  function videoPlantCycle() {
    var c1 = '#f0fdf4', c2 = '#ecfeff', accent = '#16a34a';
    function soil(c) { RR(c, 0, 430, W, 110, 0, '#92613a'); RR(c, 0, 430, W, 22, 0, '#a9744a'); for (var i = 0; i < 12; i++) CI(c, 60 + i * 78, 460 + (i % 3) * 18, 5, '#7a4e2c'); }
    return {
      id: 'sv_plant_cycle', title: '식물의 한살이 — 씨앗에서 꽃과 열매까지', topic: 'sci_bio', grades: ['elem34', 'elem46'],
      desc: '씨앗이 싹을 틔우고 자라서 꽃을 피우고 열매를 맺는 과정을 순서대로 따라가요.', emoji: '🌱', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🌱', '식물의 한살이', '씨앗에서 꽃과 열매까지', { c1: c1, c2: c2, accent: accent, say: '작은 씨앗 하나가 어떻게 꽃을 피울까요? 식물의 한살이를 함께 따라가 봐요.' }),
        { dur: 7.4, title: '① 씨앗', say: '흙 속에 심은 씨앗은 물을 먹고 부풀어요. 그리고 아래로 뿌리가, 위로 싹이 나와요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          var sw = 1 + 0.15 * clamp01(u * 1.6);
          c.save(); c.translate(480, 420); c.scale(sw, sw); E(c, '🌰', 0, 0, 56); c.restore();
          var root = clamp01(seg(u, 0.25, 0.9));
          if (root > 0) { LN(c, 480, 438, 480 + Math.sin(t) * 6, 438 + 46 * root, '#a3e635', 5); LN(c, 480, 452, 458, 470, '#a3e635', 3); LN(c, 480, 456, 504, 474, '#a3e635', 3); }
          T(c, '💧 물 · 🌬️ 공기', 480, 130, 26, '#15803d', 900);
          capBar(c, '① 씨앗이 물을 먹고 부풀어요');
        } },
        { dur: 8.2, title: '② 싹과 잎', say: '싹이 자라 줄기가 되고, 햇빛을 받아 잎이 점점 커져요. 잎은 스스로 양분을 만들어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          var g = pop(clamp01(u * 1.15));
          var stemH = 220 * g;
          LN(c, 480, 432, 480, 432 - stemH, '#22c55e', 9);
          for (var i = 0; i < 2; i++) {
            var ly = 400 - i * 70 * g, dir = i % 2 ? 1 : -1;
            c.save(); c.translate(480 + dir * 46 * g, ly); c.rotate(dir * 0.5); c.scale(g, g);
            c.beginPath(); c.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.strokeStyle = '#16a34a'; c.lineWidth = 3; c.stroke(); c.restore();
          }
          E(c, '☀️', 150, 140, 76, Math.sin(t) * 0.1);
          for (var k = 0; k < 7; k++) { var cyc = ((t * 0.5 + k * 0.14) % 1); c.save(); c.globalAlpha = 1 - cyc; E(c, '💧', 700 + (k * 31) % 120, 100 + cyc * 180, 22); c.restore(); }
          capBar(c, '② 싹이 자라 줄기와 잎이 돼요');
        } },
        { dur: 8.2, title: '③ 꽃', say: '잎이 충분히 자라면 꽃이 피어요. 꽃가루가 옮겨지면서 씨를 만들 준비를 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          LN(c, 480, 432, 480, 250, '#22c55e', 10);
          c.save(); c.translate(480 + 46, 340); c.rotate(0.5); c.beginPath(); c.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.restore();
          c.save(); c.translate(480 - 46, 320); c.rotate(-0.5); c.beginPath(); c.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.restore();
          var bloom = pop(clamp01(u * 1.5));
          c.save(); c.translate(480, 220); c.scale(bloom, bloom);
          for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + t * 0.3; c.save(); c.translate(Math.cos(a) * 42, Math.sin(a) * 42); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2); c.fillStyle = '#f472b6'; c.fill(); c.restore(); }
          CI(c, 0, 0, 26, '#fde047'); c.restore();
          E(c, '🐝', 640 + Math.sin(t * 2) * 24, 170 + Math.cos(t * 3) * 12, 46);
          capBar(c, '③ 꽃이 활짝 피어요 🌸');
        } },
        { dur: 8.6, title: '④ 열매와 씨앗', say: '꽃이 지고 열매가 열려요. 열매 속에는 새 씨앗이 들어 있고, 다시 땅에 심으면 새로운 한살이가 시작돼요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          LN(c, 480, 432, 480, 250, '#22c55e', 10);
          var f = pop(clamp01(u * 1.6));
          c.save(); c.translate(480, 240); c.scale(f, f); CI(c, 0, 0, 54, '#ef4444'); CI(c, -18, -18, 14, 'rgba(255,255,255,.45)'); LN(c, 0, -52, 6, -68, '#16a34a', 6); c.restore();
          c.save(); c.translate(480 + 58, 300); c.rotate(0.5); c.beginPath(); c.ellipse(0, 0, 46, 20, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.restore();
          if (u > 0.35) { for (var i = 0; i < 3; i++) { var cyc = clamp01((u - 0.35 - i * 0.08) * 2); E(c, '🌰', 430 + i * 50, 300 + cyc * 110, 30); } }
          var r = 64;
          c.save(); c.translate(830, 130); c.rotate(-0.2);
          ['🌰', '🌱', '🌸', '🍎'].forEach(function (e, i) { var a = i * Math.PI / 2 - Math.PI / 2; E(c, e, Math.cos(a) * r, Math.sin(a) * r, 32); });
          c.restore();
          capBar(c, '④ 열매 속 씨앗으로 다시 시작!');
        } },
        outroScene(['씨앗 → 싹 → 꽃 → 열매', '열매 속 씨앗으로 한살이가 이어져요', '식물은 햇빛·물·공기가 필요해요'], { say: '씨앗이 싹을 틔우고, 꽃을 피우고, 열매를 맺어요. 열매 속 씨앗에서 다시 새로운 한살이가 시작돼요!' })
      ]
    };
  }

  /* ⑥ 배추흰나비의 한살이 (과학·생물) */
  function videoButterfly() {
    var c1 = '#fffdf0', c2 = '#f0fdf4', accent = '#eab308';
    function leaf(c, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(90, -70, 200, -40, 250, 20); c.bezierCurveTo(180, 80, 70, 80, 0, 0); c.closePath();
      c.fillStyle = '#4ade80'; c.fill(); c.strokeStyle = '#16a34a'; c.lineWidth = 4; c.stroke();
      LN(c, 10, 6, 220, 14, '#16a34a', 3); c.restore();
    }
    return {
      id: 'sv_butterfly', title: '배추흰나비의 한살이 — 알·애벌레·번데기·나비', topic: 'sci_bio', grades: ['elem34', 'elem46'],
      desc: '배추흰나비가 알 → 애벌레 → 번데기 → 나비로 변하는 과정을 따라가요.', emoji: '🦋', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🦋', '배추흰나비의 한살이', '알 · 애벌레 · 번데기 · 나비', { c1: c1, c2: c2, accent: accent, say: '작은 알 하나가 어떻게 예쁜 나비가 될까요? 배추흰나비의 한살이를 함께 보아요.' }),
        { dur: 7.4, title: '① 알', say: '나비는 잎 뒤에 작은 알을 낳아요. 알은 며칠 뒤 부화해서 애벌레가 돼요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent); leaf(c, 140, 300, 1.9);
          for (var i = 0; i < 5; i++) CI(c, 330 + i * 46, 300 + Math.sin(t * 2 + i) * 3 - i * 6, 11, '#fef08a', '#ca8a04', 2);
          var w = pop(clamp01(u * 2));
          if (w > 0.2) { c.save(); c.globalAlpha = (w - 0.2) * 1.2; E(c, '🐛', 360, 270, 30 + w * 14); c.restore(); }
          capBar(c, '① 잎 뒤에 알을 낳아요');
        } },
        { dur: 9, title: '② 애벌레', say: '깨어난 애벌레는 배추 잎을 열심히 먹으며 몸집을 크게 키워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent); leaf(c, 120, 340, 2);
          var cx = 250 + clamp01(u) * 420, y = 380 + Math.sin(t * 8) * 5;
          for (var i = 0; i < 7; i++) CI(c, cx - i * 28, y + Math.sin(t * 8 - i * 0.7) * 6, 19 - (i === 6 ? 3 : 0), '#86efac', '#16a34a', 3);
          CI(c, cx + 12, y - 8, 3, '#1f2937'); E(c, '🍃', cx + 48, y + 4, 34);
          T(c, '뿌직 뿌직!', cx, y - 56, 24, '#15803d', 900);
          /* 성장 자 눈금 */
          RR(c, 90, 120, 320, 14, 7, '#e2e8f5'); RR(c, 90, 120, 320 * clamp01(u), 14, 7, accent);
          T(c, '몸집이 점점 커져요', 250, 100, 20, '#71600a', 800);
          capBar(c, '② 애벌레는 잎을 먹고 계속 자라요');
        } },
        { dur: 8.2, title: '③ 번데기', say: '애벌레가 충분히 자라면 몸을 단단한 번데기로 바꿔요. 번데기 안에서 나비의 몸이 만들어져요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent);
          LN(c, 480, 0, 480, 180, '#92400e', 8); LN(c, 480, 150, 520, 200, '#92400e', 5);
          c.save(); c.translate(480, 270 + Math.sin(t * 2) * 4); c.rotate(Math.sin(t * 3) * 0.04 + 0.1);
          RR(c, -36, -84, 72, 168, 36, '#d9f99d', '#4d7c0f', 4);
          CI(c, 0, -120, 22, '#bef264', '#4d7c0f', 4);
          c.restore();
          if (u > 0.55) { c.save(); c.globalAlpha = (u - 0.55) * 2; CI(c, 480, 280, 70, 'rgba(250,204,21,.28)'); c.restore(); }
          capBar(c, '③ 번데기 안에서 나비로 변신 중!');
        } },
        { dur: 8.8, title: '④ 나비', say: '번데기를 뚫고 나비가 나와요. 날개를 펼치고 꽃을 찾아 날아가요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent);
          var fly = pop(clamp01(u * 1.4));
          var bx = 340 + clamp01(u) * 300, by = 320 - Math.sin(t * 1.6) * 22 + (1 - fly) * 30;
          if (u < 0.35) { E(c, '🌸', 180, 400, 56); E(c, '🌼', 800, 420, 52); }
          var flap = Math.abs(Math.sin(t * 7)) * 0.8 + 0.2;
          c.save(); c.translate(bx, by);
          c.save(); c.scale(flap, 1);
          c.beginPath(); c.ellipse(-52, -22, 54, 38, -0.4, 0, Math.PI * 2); c.fillStyle = '#f1f5f9'; c.fill(); c.strokeStyle = '#94a3b8'; c.lineWidth = 3; c.stroke();
          c.beginPath(); c.ellipse(-44, 30, 40, 30, 0.3, 0, Math.PI * 2); c.fillStyle = '#fef9c3'; c.fill(); c.stroke();
          c.restore();
          c.save(); c.scale(flap, 1);
          c.beginPath(); c.ellipse(52, -22, 54, 38, 0.4, 0, Math.PI * 2); c.fillStyle = '#f1f5f9'; c.fill(); c.strokeStyle = '#94a3b8'; c.lineWidth = 3; c.stroke();
          c.beginPath(); c.ellipse(44, 30, 40, 30, -0.3, 0, Math.PI * 2); c.fillStyle = '#fef9c3'; c.fill(); c.stroke();
          c.restore();
          RR(c, -8, -42, 16, 86, 8, '#334155');
          CI(c, 0, -58, 4, '#f97316'); CI(c, 8, -58, 4, '#f97316');
          c.restore();
          capBar(c, '④ 날개를 활짝 펴고 날아가요 🦋');
        } },
        outroScene(['알 → 애벌레 → 번데기 → 나비', '번데기 안에서 몸이 완전히 바뀌어요', '이런 과정을 탈바꿈이라고 해요'], { say: '알, 애벌레, 번데기, 나비. 번데기 안에서 몸이 완전히 바뀌는 것을 탈바꿈이라고 해요. 정말 신기하죠?' })
      ]
    };
  }

  /* ⑦ 태양계 8개 행성 (과학·우주) */
  function videoSolar() {
    var c1 = '#0f172a', c2 = '#1e1b4b', accent = '#fbbf24';
    var inner = [
      { n: '수성', e: '🪨', col: '#cbd5e1', r: 100, p: 0.0 }, { n: '금성', e: '🌕', col: '#fcd34d', r: 135, p: 0.35 },
      { n: '지구', e: '🌍', col: '#38bdf8', r: 172, p: 0.7 }, { n: '화성', e: '🔴', col: '#f87171', r: 208, p: 0.15 }
    ];
    var outer = [
      { n: '목성', e: '🟠', col: '#fdba74', r: 104, p: 0.1 }, { n: '토성', e: '🪐', col: '#fde68a', r: 142, p: 0.55 },
      { n: '천왕성', e: '🔵', col: '#67e8f9', r: 178, p: 0.85 }, { n: '해왕성', e: '🔷', col: '#818cf8', r: 212, p: 0.3 }
    ];
    function starfield(c, t) {
      for (var i = 0; i < 60; i++) {
        var x = (i * 137) % W, y = 60 + (i * 89) % (H - 80);
        c.save(); c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i); CI(c, x, y, (i % 3) ? 1.4 : 2.4, '#e0e7ff'); c.restore();
      }
    }
    function orbitScene(list, title, sayTxt, tagTxt) {
      return { dur: 9.4, title: title, say: sayTxt, draw: function (c, u, t) {
        BG(c, c1, c2); starfield(c, t); topBarDark(c, '태양계 8개 행성');
        var sx = 352, sy = 300;
        var glow = 58 + Math.sin(t * 2) * 5;
        CI(c, sx, sy, glow + 18, 'rgba(251,191,36,.25)'); CI(c, sx, sy, glow, '#fbbf24');
        T(c, '태양', sx, sy, 26, '#78350f', 900);
        list.forEach(function (p, i) {
          var a = p.p * Math.PI * 2 + t * 0.25 * (1 / (1 + i * 0.15));
          var px = sx + Math.cos(a) * p.r, py = sy + Math.sin(a) * p.r * 0.52;
          c.save(); c.globalAlpha = 0.55; c.beginPath(); c.ellipse(sx, sy, p.r, p.r * 0.52, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(148,163,184,.4)'; c.lineWidth = 1.5; c.setLineDash([6, 6]); c.stroke(); c.restore();
          CI(c, px, py, 19, p.col); CI(c, px - 5, py - 6, 6, 'rgba(255,255,255,.55)');
          T(c, p.n, px, py - 32, 17, '#e2e8f0', 900);
        });
        RR(c, 560, 90, 350, 70, 18, 'rgba(15,23,42,.6)', 'rgba(148,163,184,.35)', 1.5);
        T(c, tagTxt, 735, 114, 19, accent, 900); T(c, title, 735, 140, 18, '#e2e8f0', 800);
      } };
    }
    function topBarDark(c, label) {
      RR(c, 0, 0, W, 46, 0, 'rgba(15,23,42,.55)');
      CI(c, 30, 23, 7, accent); T(c, label, 46, 24, 18, '#e2e8f0', 800, 'left');
      T(c, '공부 아지트 자체 제작', W - 24, 24, 14, '#94a3b8', 700, 'right');
    }
    return {
      id: 'sv_solar', title: '태양계 8개 행성 여행', topic: 'sci_space', grades: ['elem34', 'elem46'],
      desc: '태양을 중심으로 수성·금성·지구·화성, 그리고 목성·토성·천왕성·해왕성이 도는 모습을 보며 순서를 익혀요.', emoji: '🪐', c1: '#141b3a', c2: '#1e1b4b', dark: true, lang: 'ko-KR',
      scenes: [
        titleScene('🪐', '태양계 8개 행성 여행', '수 · 금 · 지 · 화 · 목 · 토 · 천 · 해', { c1: '#141b3a', c2: '#1e1b4b', accent: accent, dark: true, say: '태양계에는 여덟 개의 행성이 태양 주위를 돌고 있어요. 함께 여행해 볼까요?' }),
        { dur: 8, title: '태양', say: '태양계의 중심에는 아주 뜨겁고 큰 태양이 있어요. 모든 행성은 태양의 둘레를 돌아요.', draw: function (c, u, t) {
          BG(c, c1, c2); for (var i = 0; i < 60; i++) { var x = (i * 137) % W, y = 60 + (i * 89) % (H - 80); CI(c, x, y, (i % 3) ? 1.4 : 2.4, '#e0e7ff'); } topBarDark(c, '태양계 8개 행성');
          var g = 150 + Math.sin(t * 3) * 8;
          CI(c, W / 2, 280, g + 44, 'rgba(251,191,36,.18)'); CI(c, W / 2, 280, g + 20, 'rgba(251,191,36,.3)'); CI(c, W / 2, 280, g, '#fbbf24');
          T(c, '태양', W / 2, 280, 52, '#78350f', 900);
          for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6 + t * 0.4; LN(c, W / 2 + Math.cos(a) * (g + 26), 280 + Math.sin(a) * (g + 26), W / 2 + Math.cos(a) * (g + 58), 280 + Math.sin(a) * (g + 58), '#fbbf24', 5); }
          T(c, '태양계의 중심 — 모든 행성이 태양 둘레를 돌아요', W / 2, 494, 22, '#fde68a', 800);
        } },
        orbitScene(inner, '안쪽 행성 4개', '태양과 가까운 안쪽 행성은 수성, 금성, 지구, 화성 순서예요. 단단한 땅이 있어요.', '안쪽 행성 · 지구형'),
        orbitScene(outer, '바깥 행성 4개', '태양과 먼 바깥 행성은 목성, 토성, 천왕성, 해왕성 순서예요. 크기가 아주 커요.', '바깥 행성 · 목성형'),
        { dur: 9, title: '행성 순서', say: '수성, 금성, 지구, 화성, 목성, 토성, 천왕성, 해왕성. 태양에서 가까운 순서대로 기억해요!', draw: function (c, u, t) {
          BG(c, c1, c2); for (var i = 0; i < 60; i++) { var x = (i * 137) % W, y = 60 + (i * 89) % (H - 80); CI(c, x, y, 1.4, '#e0e7ff'); } topBarDark(c, '태양계 8개 행성');
          T(c, '태양에서 가까운 순서', W / 2, 92, 26, accent, 900);
          var names = ['수성', '금성', '지구', '화성', '목성', '토성', '천왕성', '해왕성'];
          var cols = ['#cbd5e1', '#fcd34d', '#38bdf8', '#f87171', '#fdba74', '#fde68a', '#67e8f9', '#818cf8'];
          names.forEach(function (n, i) {
            var a = pop(clamp01((u - i * 0.08) * 5));
            if (a <= 0) return;
            var px = 84 + i * 113, py = 250;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 16);
            var rr = i === 4 ? 42 : (i === 5 ? 40 : (i === 7 ? 34 : 26));
            CI(c, px, py, rr, cols[i]);
            if (i === 5) { c.save(); c.translate(px, py); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, 58, 12, 0, 0, Math.PI * 2); c.strokeStyle = '#fef3c7'; c.lineWidth = 5; c.stroke(); c.restore(); }
            T(c, n, px, py + 76, 20, '#e2e8f0', 900);
            c.restore();
          });
          T(c, '수 · 금 · 지 · 화 · 목 · 토 · 천 · 해', W / 2, 420, 32, '#fde68a', 900);
          T(c, '이 순서를 외워 두면 태양계 박사!', W / 2, 476, 22, '#c7d2fe', 800);
        } },
        { dur: 6.2, title: '정리', say: '태양계의 여덟 행성은 수성, 금성, 지구, 화성, 목성, 토성, 천왕성, 해왕성이에요. 정말 잘 따라왔어요!', draw: function (c, u) {
          BG(c, c1, c2); topBarDark(c, '태양계 8개 행성');
          T(c, '🎉 오늘 배운 것 정리', W / 2, 100, 34, '#fde68a', 900);
          ['태양은 태양계의 중심!', '행성은 태양 둘레를 돌아요', '수·금·지·화·목·토·천·해'].forEach(function (s, i) {
            var a = pop(clamp01((u - i * 0.15) * 3)); if (a <= 0) return;
            c.save(); c.globalAlpha = a; RR(c, 100, 170 + i * 84, 760, 62, 18, 'rgba(30,41,90,.75)', 'rgba(148,163,184,.35)', 1.5);
            T(c, s, W / 2, 202 + i * 84, 26, '#e2e8f0', 800); c.restore();
          });
        } }
      ]
    };
  }

  /* ⑧ 달의 모양 변화 (과학·우주) */
  function videoMoon() {
    var c1 = '#101935', c2 = '#1e1b4b', accent = '#c4b5fd';
    function topDark(c, label) {
      RR(c, 0, 0, W, 46, 0, 'rgba(15,23,42,.55)');
      CI(c, 30, 23, 7, accent); T(c, label, 46, 24, 18, '#e2e8f0', 800, 'left');
      T(c, '공부 아지트 자체 제작', W - 24, 24, 14, '#94a3b8', 700, 'right');
    }
    function moonPhase(c, x, y, r, p) {
      p = ((p % 1) + 1) % 1;
      CI(c, x, y, r, '#273449');
      var mirror = p > 0.5 ? -1 : 1, q = p > 0.5 ? 1 - p : p;
      c.save(); c.translate(x, y); c.scale(mirror, 1);
      c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
      var k = Math.cos(q * Math.PI * 2), rx = Math.max(0.01, r * Math.abs(k));
      if (k >= 0) c.ellipse(0, 0, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
      else c.ellipse(0, 0, rx, r, 0, Math.PI / 2, Math.PI * 1.5, false);
      c.closePath(); c.fillStyle = '#f8fafc'; c.fill();
      c.restore();
      CI(c, x, y, r, null, '#94a3b8', 1.5);
    }
    var phases = ['삭', '초승달', '상현달', '보름달', '하현달', '그믐달'];
    return {
      id: 'sv_moon', title: '달의 모양은 왜 바뀔까?', topic: 'sci_space', grades: ['elem46'],
      desc: '달이 지구 둘레를 돌면서 햇빛을 받는 면 중 우리가 보는 부분이 달라져요. 삭·초승달·상현달·보름달을 그려요.', emoji: '🌕', c1: '#141b3a', c2: '#1e1b4b', lang: 'ko-KR',
      scenes: [
        { dur: 6, title: '달의 모양 변화', say: '달의 모양은 왜 매일 바뀌는 걸까요? 달의 모양이 변하는 까닭을 함께 살펴봐요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          CI(c, 90, 90, 130, 'rgba(255,255,255,.06)'); CI(c, 870, 470, 170, 'rgba(196,181,253,.08)');
          E(c, '🌕', W / 2, 170, 110, Math.sin(t * 2) * 0.08);
          T(c, '달의 모양은 왜 바뀔까?', W / 2, 318, 52, '#f5f3ff', 900);
          T(c, '지구 둘레를 도는 달의 여행', W / 2, 390, 24, '#c7d2fe', 800);
        } },
        { dur: 8.2, title: '달은 빛을 내지 않아요', say: '달은 스스로 빛을 내지 않아요. 태양 빛을 받아 반사하는 부분만 우리에게 보여요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          E(c, '☀️', 110, 270, 96);
          for (var i = 0; i < 4; i++) AR(c, 190, 240 + i * 20, 400, 240 + i * 20, '#fbbf24', 3);
          CI(c, 520, 280, 64, '#3b82f6'); CI(c, 500, 260, 24, '#4ade80'); T(c, '지구', 520, 360, 20, '#bfdbfe', 800);
          CI(c, 760, 280, 46, '#334155'); c.save(); c.beginPath(); c.arc(760, 280, 46, 0, Math.PI * 2); c.clip(); c.fillStyle = '#f8fafc'; c.fillRect(714, 234, 46, 92); c.restore();
          CI(c, 760, 280, 46, null, '#94a3b8', 2);
          T(c, '달이 스스로 빛을 내지 않아요', W / 2, 470, 24, '#fde68a', 900);
          T(c, '☀️ 태양 빛을 반사!', W / 2, 508, 20, '#c7d2fe', 800);
        } },
        { dur: 8.8, title: '달의 공전', say: '달은 지구 둘레를 한 달에 한 바퀴 돌아요. 달의 반은 늘 햇빛을 받고, 반대쪽은 어두워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          var cx = 480, cy = 300, R = 170;
          E(c, '☀️', 70, cy, 76);
          c.save(); c.beginPath(); c.ellipse(cx, cy, R, R, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(148,163,184,.45)'; c.lineWidth = 2; c.setLineDash([7, 7]); c.stroke(); c.restore();
          CI(c, cx, cy, 54, '#3b82f6'); CI(c, cx - 18, cy - 16, 20, '#4ade80'); T(c, '지구', cx, cy + 6, 20, '#fff', 900);
          var a = -Math.PI / 2 + t * 0.5;
          var mx = cx + Math.cos(a) * R, my = cy + Math.sin(a) * R;
          var litLeft = Math.cos(a) < 0; /* 태양이 왼쪽 → 왼쪽 반이 밝음 */
          CI(c, mx, my, 30, '#334155');
          c.save(); c.beginPath(); c.arc(mx, my, 30, 0, Math.PI * 2); c.clip();
          c.fillStyle = '#f8fafc'; c.fillRect(litLeft ? mx - 30 : mx, my - 30, 30, 60); c.restore();
          CI(c, mx, my, 30, null, '#cbd5e1', 2);
          T(c, '달', mx, my - 44, 18, '#e2e8f0', 800);
          T(c, '달은 한 달에 한 바퀴 지구 둘레를 돌아요', W / 2, 500, 21, '#fde68a', 900);
        } },
        { dur: 10.4, title: '보이는 모양이 달라져요', say: '달의 위치가 바뀌면서 우리가 보는 밝은 부분의 모양도 삭, 초승달, 상현달, 보름달, 하현달, 그믐달 순서로 바뀌어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          T(c, '지구에서 보는 달의 모양', W / 2, 92, 26, accent, 900);
          var vals = [0, 0.12, 0.25, 0.5, 0.75, 0.9];
          vals.forEach(function (p, i) {
            var a = pop(clamp01((u - i * 0.1) * 5)); if (a <= 0) return;
            var px = 100 + i * 152, py = 268;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 14);
            moonPhase(c, px, py, 52, p);
            T(c, phases[i], px, py + 84, 22, '#f1f5f9', 900);
            c.restore();
          });
          /* 전체 흐름 화살표 */
          AR(c, 60, 388, 900, 388, 'rgba(148,163,184,.6)', 3);
          T(c, '삭 → 초승달 → 상현달 → 보름달 → 하현달 → 그믐달 → 다시 삭', W / 2, 420, 19, '#c7d2fe', 800);
          T(c, '보름달이 되기까지 약 15일!', W / 2, 466, 22, '#fde68a', 900);
        } },
        { dur: 6.6, title: '정리', say: '달은 스스로 빛을 내지 않고, 지구 둘레를 약 한 달에 한 번 돌면서 모양이 바뀌어 보여요. 정말 잘했어요!', draw: function (c, u) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          T(c, '🎉 오늘 배운 것 정리', W / 2, 96, 34, '#fde68a', 900);
          ['달은 태양 빛을 반사해요', '달은 약 한 달(29.5일)에 한 바퀴 공전', '그래서 삭→보름달→삭으로 모양이 바뀌어요'].forEach(function (s, i) {
            var a = pop(clamp01((u - i * 0.15) * 3)); if (a <= 0) return;
            c.save(); c.globalAlpha = a; RR(c, 90, 166 + i * 84, 780, 62, 18, 'rgba(30,41,90,.75)', 'rgba(148,163,184,.35)', 1.5);
            T(c, s, W / 2, 198 + i * 84, 24, '#e2e8f0', 800); c.restore();
          });
        } }
      ]
    };
  }

  /* ⑨ 한국사 5천 년 (역사·한국사) */
  var VIDEO_HISTORY_KR = timelineVideo({
    id: 'sv_history_kr', title: '한국사 5천 년 한눈에', sub: '고조선에서 대한민국까지', emoji: '🏯',
    topic: 'his_kr', grades: ['elem46', 'mid13'],
    desc: '고조선 → 삼국 → 남북국 → 고려 → 조선 → 대한민국까지, 한국사 큰 흐름을 연표로 따라가요.',
    c1: '#fff7e8', c2: '#eef4ff', accent: '#b45309',
    sayIntro: '우리 역사 오천 년을 한눈에 따라가 볼까요? 고조선부터 대한민국까지 큰 흐름을 연표로 정리해요.',
    sayOutro: '고조선, 삼국 시대, 통일신라와 발해, 고려, 조선, 그리고 대한민국. 큰 흐름이 잡히나요?'
  }, [
    { year: '기원전 2333년', short: '고조선', name: '고조선', emoji: '🐻', desc: '단군이 세운 우리나라 최초의 나라\n8개 조항의 법률로 백성을 다스렸어요' },
    { year: '기원 전후~7세기', short: '삼국', name: '삼국 시대', emoji: '⚔️', desc: '고구려 · 백제 · 신라가 겨루며 성장\n고구려 광개토대왕은 영토를 넓혔어요' },
    { year: '676년 · 698년', short: '남북국', name: '통일신라와 발해', emoji: '🏛️', desc: '신라가 삼국을 통일하고, 대조영이 발해를 세웠어요\n불국사 · 석굴암 같은 문화유산이 남았어요' },
    { year: '918년', short: '고려', name: '고려', emoji: '🏺', desc: '왕건이 세운 나라 · 거란과 몽골의 침입을 이겨 냈어요\n세계 최고의 금속 활자, 고려청자, 팔만대장경' },
    { year: '1392년', short: '조선', name: '조선', emoji: '👑', desc: '이성계가 세운 나라 · 500년 이상 이어졌어요\n세종대왕의 훈민정음, 거북선과 이순신 장군' },
    { year: '1897년 · 1948년', short: '대한민국', name: '대한제국과 대한민국', emoji: '🇰🇷', desc: '일제에 맞서 독립을 외치고, 1948년 대한민국 정부가 섰어요\n지금 우리가 사는 나라' }
  ], 6.6);

  /* ⑩ 세계사: 4대 문명에서 로마까지 (역사·세계사) */
  var VIDEO_HISTORY_WORLD = timelineVideo({
    id: 'sv_history_world', title: '세계사 한 바퀴 — 4대 문명에서 로마까지', sub: '문명이 태어나고 제국이 세워진 이야기', emoji: '🏛️',
    topic: 'his_world', grades: ['elem46', 'mid13'],
    desc: '나일강·티그리스강의 4대 문명에서 그리스, 알렉산드로스 제국, 로마 제국의 흥망까지 따라가요.',
    c1: '#eef5ff', c2: '#fff4e6', accent: '#1d4ed8',
    sayIntro: '세계의 큰 역사를 한 바퀴 돌아볼까요? 네 개의 큰 문명에서 로마 제국까지 함께 가요.',
    sayOutro: '4대 문명, 고대 그리스, 알렉산드로스 제국, 로마 제국. 세계사의 큰 물줄기가 보이나요?'
  }, [
    { year: '기원전 3500년경', short: '4대 문명', name: '4대 문명의 탄생', emoji: '🏜️', desc: '이집트 · 메소포타미아 · 인도 · 중국\n큰 강가에서 문자와 도시가 태어났어요' },
    { year: '기원전 8~5세기', short: '그리스', name: '고대 그리스', emoji: '🏛️', desc: '아테네의 민주정치, 철학과 올림픽\n파르테논 신전 같은 아름다운 건축' },
    { year: '기원전 4세기', short: '알렉산드로스', name: '알렉산드로스 제국', emoji: '⚔️', desc: '동서양을 잇는 대제국을 세웠어요\n그리스 문화가 널리 퍼졌어요' },
    { year: '기원전 509년', short: '로마', name: '로마 공화정과 제국', emoji: '🏟️', desc: '지중해를 하나로 묶은 대제국\n콜로세움, 도로, 법률이 남았어요' },
    { year: '476년', short: '로마 멸망', name: '로마의 분열과 멸망', emoji: '🛡️', desc: '동·서로 나뉜 뒤 서로마가 멸망했어요\n그 뒤 중세 유럽이 시작됐어요' }
  ], 7);

  /* ⑪ 세종대왕과 훈민정음 (역사·인물·사건) */
  var VIDEO_KING_SEJONG = timelineVideo({
    id: 'sv_sejong', title: '세종대왕과 훈민정음', sub: '백성을 위해 만든 우리 글자', emoji: '👑',
    topic: 'his_fig', grades: ['elem46', 'mid13'],
    desc: '세종대왕이 훈민정음을 만들고 반포한 이야기와, 그때 만든 과학 발명품을 따라가요.',
    c1: '#fff7e0', c2: '#f2f7ff', accent: '#a16207',
    sayIntro: '세종대왕은 왜 훈민정음을 만들었을까요? 세종대왕의 이야기를 시간 순서대로 따라가요.',
    sayOutro: '세종대왕이 만든 훈민정음이 오늘날 우리가 쓰는 한글이었어요. 글자를 만든 마음, 정말 멋지죠?'
  }, [
    { year: '1418년', short: '즉위', name: '왕이 된 세종', emoji: '👑', desc: '조선의 네 번째 왕이 되었어요\n겨레와 공부를 좋아하는 왕자였어요' },
    { year: '1420년', short: '집현전', name: '집현전과 과학 발명', emoji: '🔭', desc: '학자들과 함께 공부하고 측우기 · 해시계 · 물시계를 만들었어요' },
    { year: '1443년', short: '훈민정음', name: '훈민정음 창제', emoji: '📜', desc: '누구나 쉽게 배울 수 있는 새 글자를 만들었어요\n자음 14자와 모음 10자' },
    { year: '1446년', short: '반포', name: '훈민정음 반포', emoji: '📖', desc: '온 백성에게 널리 알렸어요\n「백성을 가르치는 바른 소리」라는 뜻이에요' },
    { year: '오늘날', short: '한글', name: '오늘날의 한글', emoji: '🇰🇷', desc: '우리 국어를 적는 우리 글자\n배우기 쉬워 세상에 자랑할 만한 문화유산' }
  ], 7);

  /* ⑫ 요일 챈트 (영어·챈트) */
  var VIDEO_DAYS_CHANT = chantVideo({
    id: 'sv_chant_days', title: 'Days of the Week Chant — 요일 챈트', sub: '일요일부터 토요일까지 따라 불러요', emoji: '🎵',
    topic: 'eng_chant', grades: ['elem13', 'elem34', 'elem46'],
    desc: 'Sunday부터 Saturday까지, 일주일 요일을 리듬에 맞춰 반복하며 익혀요.',
    c1: '#eef4ff', c2: '#f6efff', accent: '#7c5cff',
    sayIntro: 'Let us sing the days of the week together! 요일 챈트를 함께 불러 봐요.',
    sayOutro: 'Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday! 잘 불렀어요!',
    outro: ['Sunday · Monday · Tuesday', 'Wednesday · Thursday · Friday', 'Saturday — 일주일 완성!']
  }, [
    { en: 'Sunday', ko: '일요일', emoji: '☀️', extra: 'Sun + day', say: 'Sunday. 일요일. Sunday, it is Sunday!' },
    { en: 'Monday', ko: '월요일', emoji: '🌙', extra: 'Moon + day', say: 'Monday. 월요일. Monday, it is Monday!' },
    { en: 'Tuesday', ko: '화요일', emoji: '🎒', extra: 'Tues + day', say: 'Tuesday. 화요일. Tuesday, it is Tuesday!' },
    { en: 'Wednesday', ko: '수요일', emoji: '📚', extra: 'Wednes + day', say: 'Wednesday. 수요일. Wednesday, it is Wednesday!' },
    { en: 'Thursday', ko: '목요일', emoji: '⚡', extra: 'Thurs + day', say: 'Thursday. 목요일. Thursday, it is Thursday!' },
    { en: 'Friday', ko: '금요일', emoji: '🎉', extra: 'Fri + day', say: 'Friday. 금요일. Friday, it is Friday!' },
    { en: 'Saturday', ko: '토요일', emoji: '🎮', extra: 'Sat + day', say: 'Saturday. 토요일. Saturday, it is Saturday!' }
  ]);

  /* ⑬ 인사 챈트 (영어·챈트) */
  var VIDEO_GREET_CHANT = chantVideo({
    id: 'sv_chant_greet', title: 'Hello! Greetings Chant — 인사 챈트', sub: '만났을 때 · 헤어질 때 인사 표현', emoji: '👋',
    topic: 'eng_chant', grades: ['elem13', 'elem34', 'elem46'],
    desc: 'Hello, Good morning, How are you?, Thank you, Goodbye — 하루 인사 표현을 챈트로 익혀요.',
    c1: '#fff7e6', c2: '#eefaff', accent: '#e07b00',
    sayIntro: 'Hello! Let us chant our greetings together. 인사 챈트를 함께 불러 봐요.',
    sayOutro: 'Hello! Good morning! How are you? I am fine, thank you! Goodbye! 잘했어요!',
    outro: ['Hello! 👋 안녕', 'How are you? 😊 잘 지내?', 'Thank you! · Goodbye! 🙌']
  }, [
    { en: 'Hello!', ko: '안녕!', emoji: '👋', extra: '만났을 때', say: 'Hello! 안녕! Hello, hello!' },
    { en: 'Good morning!', ko: '좋은 아침!', emoji: '☀️', extra: '아침 인사', say: 'Good morning! 좋은 아침!' },
    { en: 'Good afternoon!', ko: '좋은 오후!', emoji: '🌤️', extra: '오후 인사', say: 'Good afternoon! 좋은 오후!' },
    { en: 'How are you?', ko: '어떻게 지내?', emoji: '😊', extra: '기분 묻기', say: 'How are you? 어떻게 지내?' },
    { en: "I'm fine, thank you!", ko: '잘 지내요, 고마워!', emoji: '🙌', extra: '대답하기', say: "I'm fine, thank you! 잘 지내요, 고마워!" },
    { en: 'Goodbye!', ko: '안녕히 가세요!', emoji: '👋', extra: '헤어질 때', say: 'Goodbye! 안녕히 가세요!' }
  ]);

  /* ⑭ be동사 am·is·are (영어·그래머) */
  function videoBeVerb() {
    var c1 = '#eef4ff', c2 = '#f3f0ff', accent = '#4f46e5';
    function block(c, text, x, y, bg, fg, w, size) {
      w = w || (String(text).length * (size || 30) * 0.66 + 44); size = size || 30;
      RR(c, x, y - 34, w, 68, 16, bg || '#ffffff', '#cbd5e1', 2);
      T(c, text, x + w / 2, y + 1, size, fg || '#1e2a4a', 900);
      return x + w;
    }
    function sentence(c, parts, y, a, hi) {
      var widths = [], total = 0, i, sz = 30;
      c.save(); c.font = '900 ' + sz + 'px ' + FONT;
      parts.forEach(function (p) { var w = c.measureText(p).width + 44; widths.push(w); total += w + 12; });
      c.restore();
      var x = W / 2 - (total - 12) / 2;
      parts.forEach(function (p, k) {
        if (a > k) {
          var isHi = (k === hi);
          RR(c, x, y - 34, widths[k], 68, 16, isHi ? accent : '#ffffff', isHi ? accent : '#cbd5e1', 2);
          T(c, p, x + widths[k] / 2, y + 1, sz, isHi ? '#fff' : '#1e2a4a', 900);
        }
        x += widths[k] + 12;
      });
    }
    return {
      id: 'sv_grammar_be', title: 'be동사 am · is · are 완전 정복', topic: 'eng_gram', grades: ['elem46', 'mid13'],
      desc: '주어에 따라 am, is, are를 고르는 규칙과 줄임말(I\'m, he\'s)을 문장으로 배워요.', emoji: '📝', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('📝', 'be동사 am · is · are', '주어에 따라 골라 쓰는 be동사', { c1: c1, c2: c2, accent: accent, say: '영어 문장에서 아주 자주 쓰는 be동사, am, is, are를 함께 정복해 봐요.' }),
        { dur: 8.4, title: 'I am', say: '나는 학생이에요! I am a student. 나(I)에는 am을 써요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          T(c, '주어가 I 일 때 → am', W / 2, 130, 28, accent, 900);
          sentence(c, ['I', 'am', 'a student'], 250, u * 4, 1);
          var a = pop(clamp01((u - 0.35) * 3)); if (a > 0) { c.save(); c.globalAlpha = a; T(c, '나는 학생이에요.', W / 2, 340, 30, '#334155', 800); E(c, '🙋', 800, 250, 66, Math.sin(t * 2) * 0.06); c.restore(); }
          capBar(c, 'I am = 나는 ~이에요 (I\'m)');
        } },
        { dur: 9.2, title: 'You are · He is · She is', say: '너는 내 친구야! You are my friend. 그는 선생님이야! He is my teacher. 그녀는 의사야! She is a doctor.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          sentence(c, ['You', 'are', 'my friend'], 160, clamp01((u - 0.02) * 6), 1);
          sentence(c, ['He', 'is', 'my teacher'], 280, clamp01((u - 0.28) * 6), 1);
          sentence(c, ['She', 'is', 'a doctor'], 400, clamp01((u - 0.52) *6), 1);
          T(c, 'You → are   ·   He / She → is', W / 2, 492, 24, accent, 900);
        } },
        { dur: 8.4, title: 'We are · They are', say: '우리는 친구들이야! We are friends. 그들은 축구선수들이야! They are soccer players. 여럿에는 are를 써요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          sentence(c, ['We', 'are', 'friends'], 185, clamp01((u - 0.02) * 6), 1);
          sentence(c, ['They', 'are', 'soccer players'], 330, clamp01((u - 0.35) * 6), 1);
          T(c, '여럿(We · They) → are', W / 2, 480, 26, accent, 900);
        } },
        { dur: 8.4, title: '줄임말', say: '빠르게 말할 때는 줄여서 말해요. I am은 I\'m, he is는 he\'s, she is는 she\'s, they are는 they\'re예요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          var rows = [['I am', "I'm"], ['He is', "He's"], ['She is', "She's"], ['They are', "They're"]];
          rows.forEach(function (r, i) {
            var a = pop(clamp01((u - i * 0.14) * 4)); if (a <= 0) return;
            var y = 150 + i * 82; c.save(); c.globalAlpha = a;
            RR(c, 200, y - 28, 220, 56, 14, '#ffffff', '#cbd5e1', 2); T(c, r[0], 310, y, 30, '#1e2a4a', 900);
            AR(c, 440, y, 530, y, accent, 4);
            RR(c, 550, y - 28, 240, 56, 14, accent); T(c, r[1], 670, y, 30, '#fff', 900);
            c.restore();
          });
          capBar(c, "I'm · he's · she's · they're — 아주 자주 써요!");
        } },
        { dur: 8.4, title: '확인 문제', say: '확인해 봐요! She blank my teacher. 알맞은 be동사는 무엇일까요? 정답은 is예요. She is my teacher.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          T(c, '빈칸에 알맞은 be동사는?', W / 2, 122, 28, '#334155', 900);
          sentence(c, ['She', '___', 'my teacher'], 230, 3, 1);
          var opts = ['am', 'is', 'are'];
          var reveal = u > 0.58;
          opts.forEach(function (o, i) {
            var x = 290 + i * 190, y = 380;
            var ok = o === 'is';
            RR(c, x - 70, y - 36, 140, 72, 18, reveal && ok ? '#16a34a' : '#ffffff', reveal && ok ? '#16a34a' : '#cbd5e1', 2);
            T(c, o, x, y + 1, 32, reveal && ok ? '#fff' : '#1e2a4a', 900);
            if (reveal && ok) T(c, '✓', x + 46, y - 20, 24, '#fff', 900);
          });
          if (reveal) T(c, '정답은 is! She is my teacher.', W / 2, 466, 25, '#16a34a', 900);
        } }
      ]
    };
  }

  /* ⑮ 전치사 in·on·under (영어·그래머) */
  function videoPrepositions() {
    var c1 = '#eefaf5', c2 = '#fff7ef', accent = '#0d9488';
    function box(c, x, y, s, col) {
      RR(c, x, y, 220, 150, 16, col || '#fcd9a8', '#b45309', 4);
      LN(c, x, y + 12, x + 220, y + 12, '#b45309', 3);
      LN(c, x + 110, y, x + 110, y + 150, '#d6a26a', 2, [6, 6]);
    }
    function sceneDraw(where) {
      return function (c, u, t) {
        BG(c, c1, c2); topBar(c, '전치사 in · on · under', accent);
        var bx = 360, by = 230;
        var catX = 470, catY = where === 'in' ? 300 : (where === 'on' ? 170 : 420);
        if (where === 'in') { /* 상자 앞면을 살짝 투명하게 보여 주기 */
          box(c, bx, by, null, 'rgba(253,217,168,.65)');
        } else box(c, bx, by);
        var a = pop(clamp01((u - 0.1) * 4));
        c.save(); c.globalAlpha = a;
        E(c, '🐱', catX, catY + Math.sin(t * 3) * 4, 74);
        c.restore();
        var word = where, ko = where === 'in' ? '안에' : (where === 'on' ? '위에' : '아래에');
        tag(c, word + ' — ' + ko, 780, 150, accent, '#fff', 26);
        var sent = where === 'in' ? 'The cat is in the box.' : (where === 'on' ? 'The cat is on the box.' : 'The cat is under the box.');
        var kor = where === 'in' ? '고양이는 상자 안에 있어요.' : (where === 'on' ? '고양이는 상자 위에 있어요.' : '고양이는 상자 아래에 있어요.');
        T(c, sent, W / 2, 470, 30, '#1e2a4a', 900);
        T(c, kor, W / 2, 508, 21, '#5b6b8c', 800);
      };
    }
    return {
      id: 'sv_grammar_prep', title: '전치사 in · on · under — 위치 말하기', topic: 'eng_gram', grades: ['elem34', 'elem46'],
      desc: 'in(안에) · on(위에) · under(아래에)를 고양이 그림과 문장으로 익혀요.', emoji: '🐱', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🐱', '전치사 in · on · under', '위치를 말하는 세 가지 전치사', { c1: c1, c2: c2, accent: accent, say: '고양이가 상자 안에, 위에, 아래에 있어요. 위치를 말하는 in, on, under를 배워 봐요.' }),
        { dur: 8, title: 'in — 안에', say: 'in은 안에라는 뜻이에요. The cat is in the box. 고양이는 상자 안에 있어요.', draw: sceneDraw('in') },
        { dur: 8, title: 'on — 위에', say: 'on은 위에라는 뜻이에요. The cat is on the box. 고양이는 상자 위에 있어요.', draw: sceneDraw('on') },
        { dur: 8, title: 'under — 아래에', say: 'under는 아래에라는 뜻이에요. The cat is under the box. 고양이는 상자 아래에 있어요.', draw: sceneDraw('under') },
        { dur: 9, title: '한 번에 정리', say: 'in은 안에, on은 위에, under는 아래에. 세 문장을 함께 읽어 봐요. The cat is in the box. The cat is on the box. The cat is under the box.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '전치사 in · on · under', accent);
          [{ w: 'in', k: '안에', e: '📦', y: 170, cat: '상자 안' }, { w: 'on', k: '위에', e: '⬆️', y: 270, cat: '상자 위' }, { w: 'under', k: '아래에', e: '⬇️', y: 370, cat: '상자 아래' }].forEach(function (r, i) {
            var a = pop(clamp01((u - i * 0.14) * 4)); if (a <= 0) return;
            c.save(); c.globalAlpha = a;
            RR(c, 140, r.y - 36, 680, 72, 18, 'rgba(255,255,255,.95)', '#cde7e0', 2);
            TT(c, r.w, 210, r.y, 32, '#fff', accent); T(c, r.k, 400, r.y + 1, 28, '#1e2a4a', 900);
            T(c, 'The cat is ' + r.w + ' the box.', 640, r.y + 1, 23, '#334155', 800);
            c.restore();
          });
          function TT(c2, s, x, y, size, fg, bg) { RR(c2, x - 46, y - 26, 92, 52, 14, bg); T(c2, s, x, y + 1, size, fg, 900); }
          capBar(c, 'in 안에 · on 위에 · under 아래에');
        } },
        outroScene(['in — 상자 안에 📦', 'on — 상자 위에 ⬆️', 'under — 상자 아래에 ⬇️'], { say: 'in은 안에, on은 위에, under는 아래에! 이제 위치를 영어로 말할 수 있어요. 정말 잘했어요!' })
      ]
    };
  }

  var SELF = [
    videoWaterState(), videoSolution(), videoWaterCycle(), videoSeasons(), videoPlantCycle(), videoButterfly(),
    videoSolar(), videoMoon(), VIDEO_HISTORY_KR, VIDEO_HISTORY_WORLD, VIDEO_KING_SEJONG,
    VIDEO_DAYS_CHANT, VIDEO_GREET_CHANT, videoBeVerb(), videoPrepositions()
  ];

  /* ── 전체 목록 · 등록 ───────────────────────────────── */
  var ALL = {};
  SELF.forEach(function (v) {
    v.kind = 'self';
    v.dur = v.scenes.reduce(function (a, s) { return a + s.dur; }, 0);
    v.ch = '공부 아지트 자체 제작';
    ALL[v.id] = v;
  });
  EMBEDS.forEach(function (v) {
    v.kind = 'embed';
    v.yt = 'https://www.youtube-nocookie.com/embed/' + v.ytid + '?controls=0&rel=0&modestbranding=1&disablekb=1&fs=0&playsinline=1&enablejsapi=1' +
      (v.cc ? '&cc_load_policy=1&cc_lang_pref=ko&hl=ko' : '');
    ALL[v.id] = v;
  });

  /* ── 유틸 ─────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function $(sel) { return document.querySelector(sel); }

  /* ── 상태 · 플레이어 ───────────────────────────────── */
  var state = { source: 'all', grade: 'all', topic: 'all', q: '', open: null };
  var activePlayer = null;
  var bodyRef = null;

  function stopPlayer() {
    if (activePlayer) {
      try { activePlayer.destroy(); } catch (e) {}
      activePlayer = null;
    }
    try { if (typeof window.safeSpeakStop === 'function') window.safeSpeakStop(); else if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    document.body.classList.remove('sv-fs-lock');
  }

  function speak(text, lang, rate) {
    if (!text) return;
    if (typeof window.safeSpeak === 'function') {
      try { window.safeSpeak(text, { lang: lang || 'ko-KR', rate: rate || 1, pitch: 1, report: false }); return; } catch (e) {}
    }
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text); u.lang = lang || 'ko-KR'; u.rate = rate || 1;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }
  function speakStop() {
    try { if (typeof window.safeSpeakStop === 'function') window.safeSpeakStop(); else if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  /* ── 목록 필터 ───────────────────────────────────── */
  function matches(v) {
    if (state.source !== 'all' && v.kind !== state.source) return false;
    if (state.grade !== 'all' && v.grades.indexOf(state.grade) < 0) return false;
    if (state.topic !== 'all') {
      if (state.topic.length === 3) { if (TOPICS[v.topic].sub !== state.topic) return false; }
      else if (v.topic !== state.topic) return false;
    }
    if (state.q) {
      var hay = (v.title + ' ' + (v.ch || '') + ' ' + (v.desc || '') + ' ' + TOPICS[v.topic].label).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
    }
    return true;
  }

  function cardHtml(v) {
    var t = TOPICS[v.topic];
    var grades = v.grades.map(function (g) { return '<span class="vid-pill g">' + esc(GRADE_LABEL[g] || g) + '</span>'; }).join('');
    var thumb;
    if (v.kind === 'self') {
      thumb = '<div class="vid-thumb" style="background:linear-gradient(135deg,' + v.c1 + ',' + v.c2 + ')">' +
        '<span class="big">' + v.emoji + '</span>' +
        '<span class="vid-badge self">자체 제작 · ' + fmtTime(v.dur) + '</span>' +
        '<span class="vid-playic">▶</span></div>';
    } else {
      thumb = '<div class="vid-thumb" style="background:linear-gradient(135deg,#28345c,#4a3b7a)">' +
        '<span class="big">' + t.icon + '</span>' +
        '<img loading="lazy" src="https://i.ytimg.com/vi/' + esc(v.ytid) + '/hqdefault.jpg" alt="" onerror="this.style.display=\'none\'">' +
        '<span class="vid-badge">공식 임베드</span>' +
        '<span class="vid-playic">▶</span></div>';
    }
    return '<button type="button" class="vid-card" data-vid-id="' + esc(v.id) + '">' + thumb +
      '<div class="vid-cbody"><div class="vid-ctitle">' + esc(v.title) + '</div>' +
      '<div class="vid-cmeta">' + esc(v.ch) + '</div>' +
      '<div class="vid-cpills"><span class="vid-pill">' + t.icon + ' ' + esc(t.short) + '</span>' + grades +
      (v.cc ? '<span class="vid-pill sub" style="background:#e8f1ff;color:#1d4ed8">🇰🇷 한국어 자막</span>' : '') + '</div>' +
      '</div></button>';
  }

  function renderList(body, refocus) {
    state.open = null;
    bodyRef = body;
    stopPlayer();
    var selfList = SELF.filter(matches), embList = EMBEDS.filter(matches);
    var showSelf = (state.source === 'all' || state.source === 'self');
    var showEmb = (state.source === 'all' || state.source === 'embed');
    var srcChips = SOURCE_FILTERS.map(function (s) {
      return '<button type="button" class="vid-chip" data-fset="source" data-fval="' + s.id + '" aria-pressed="' + (state.source === s.id) + '">' + esc(s.label) + '</button>';
    }).join('');
    var gradeChips = GRADE_FILTERS.map(function (g) {
      return '<button type="button" class="vid-chip" data-fset="grade" data-fval="' + g.id + '" aria-pressed="' + (state.grade === g.id) + '">' + esc(g.label) + '</button>';
    }).join('');
    var topicChips = '<button type="button" class="vid-chip" data-fset="topic" data-fval="all" aria-pressed="' + (state.topic === 'all') + '">전체</button>' +
      TOPIC_ORDER.map(function (k) {
        var t = TOPICS[k];
        return '<button type="button" class="vid-chip" data-fset="topic" data-fval="' + k + '" aria-pressed="' + (state.topic === k) + '">' + t.icon + ' ' + esc(t.short) + '</button>';
      }).join('');

    var html = '<div class="section-head"><div class="grow"><h2>📺 동영상</h2>' +
      '<div class="sub">학년과 주제로 골라 앱 안에서 바로 재생해요. <b>자체 제작 학습 영상</b>은 오프라인에서도 외부 이동 없이 재생되고, <b>공식 임베드</b>는 공식 채널 중 앱 내 재생이 허용된 영상만 담았어요. 🇰🇷 <b>한국어 자막</b> 표시가 있는 영어 음성 영상은 한국어 자막이 기본으로 켜지고 아래에 한글 핵심 요약이 함께 나와요.</div></div></div>' +
      '<div class="card pad vid-filters no-print">' +
        '<div class="vid-frow"><span class="vid-flabel">방식</span>' + srcChips + '</div>' +
        '<div class="vid-frow"><span class="vid-flabel">학년</span>' + gradeChips + '</div>' +
        '<div class="vid-frow"><span class="vid-flabel">주제</span>' + topicChips + '</div>' +
        '<div class="vid-frow"><span class="vid-flabel">찾기</span><input type="search" class="vid-search" id="svSearch" placeholder="예: 물의 순환, 세종대왕, 전치사, NASA" value="' + esc(state.q) + '"></div>' +
      '</div>';

    if (showSelf) {
      html += '<div class="vid-sec-head"><h3>⭐ 자체 제작 학습 영상</h3><span class="pill teal">앱 안 재생 · 오프라인 OK · 외부 이동 0</span><span class="tiny muted">' + selfList.length + '편</span></div>';
      html += selfList.length ? '<div class="vid-grid">' + selfList.map(cardHtml).join('') + '</div>' : '<div class="card empty">조건에 맞는 자체 제작 영상이 없어요.</div>';
    }
    if (showEmb) {
      html += '<div class="vid-sec-head"><h3>🌐 공식 임베드 영상</h3><span class="pill blue">youtube-nocookie · 임베드 허용 확인</span><span class="tiny muted">' + embList.length + '편</span></div>';
      html += embList.length ? '<div class="vid-grid">' + embList.map(cardHtml).join('') + '</div>' : '<div class="card empty">조건에 맞는 공식 임베드 영상이 없어요.</div>';
    }
    if (!(showSelf && selfList.length) && !(showEmb && embList.length)) html += '<div class="card empty">조건에 맞는 영상이 없어요. 검색어나 필터를 바꿔 보세요.</div>';

    body.innerHTML = html;

    Array.prototype.forEach.call(body.querySelectorAll('[data-fset]'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-fset'), val = b.getAttribute('data-fval');
        if (k === 'topic' && val === state.topic) state.topic = 'all'; else state[k] = val;
        renderList(body, false);
      });
    });
    var si = body.querySelector('#svSearch');
    if (si) {
      si.addEventListener('input', function () { state.q = this.value.trim(); renderList(body, true); });
    }
    Array.prototype.forEach.call(body.querySelectorAll('[data-vid-id]'), function (b) {
      b.addEventListener('click', function () { openPlayer(body, b.getAttribute('data-vid-id')); });
    });
    if (refocus) { var s2 = body.querySelector('#svSearch'); if (s2) { s2.focus(); try { s2.setSelectionRange(s2.value.length, s2.value.length); } catch (e) {} } }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ── 플레이어 화면 열기 ───────────────────────────── */
  function openPlayer(body, id) {
    var v = ALL[id]; if (!v) return;
    state.open = id; bodyRef = body;
    stopPlayer();
    if (v.kind === 'self') renderSelfPlayer(body, v);
    else renderEmbedPlayer(body, v);
    var bk = body.querySelector('#svBack');
    if (bk) bk.addEventListener('click', function () { state.open = null; renderList(body, false); });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function relatedHtml(v) {
    var rel = [];
    var same = SELF.concat(EMBEDS).filter(function (x) { return x.id !== v.id && x.topic === v.topic; }).slice(0, 4);
    if (!same.length) return '';
    return '<div class="vid-sec-head" style="margin-top:18px"><h3>같은 주제 영상</h3></div><div class="vid-grid">' + same.map(cardHtml).join('') + '</div>';
  }
  function bindRelated(body) {
    Array.prototype.forEach.call(body.querySelectorAll('[data-vid-id]'), function (b) {
      b.addEventListener('click', function () { openPlayer(body, b.getAttribute('data-vid-id')); });
    });
  }
  function descHtml(v, extra) {
    var t = TOPICS[v.topic];
    var grades = v.grades.map(function (g) { return '<span class="vid-pill g">' + esc(GRADE_LABEL[g] || g) + '</span>'; }).join('');
    var subPill = v.cc ? '<span class="vid-pill sub" style="background:#e8f1ff;color:#1d4ed8">🇰🇷 한국어 자막</span>' : '';
    var subNote = v.cc ? '<div class="small" style="margin-top:6px;color:#1d4ed8;font-weight:700">' +
      (v.sub === 'official' ? '공식 한국어 자막 트랙을 기본으로 켭니다.' : (v.sub === 'auto' ? '한국어 자동 번역 자막을 기본으로 켭니다.' : '한국어 자막(cc_load_policy)을 기본으로 켭니다.')) + '</div>' : '';
    var sumHtml = (v.sum && v.sum.length) ? '<div class="vid-sum" style="margin-top:10px;padding:10px 12px;border-radius:12px;background:#f5f8ff;border:1px solid #dbe6ff">' +
      '<div style="font-weight:900;font-size:13.5px;color:#1e3a8a;margin-bottom:4px">🇰🇷 한글 핵심 요약</div>' +
      '<ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.65;color:#24324a">' + v.sum.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' : '';
    return '<div class="card pad vid-desc">' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><span class="vid-pill">' + t.icon + ' ' + esc(t.label) + '</span>' + grades + subPill +
      (v.kind === 'self' ? '<span class="pill teal">자체 제작 · ' + fmtTime(v.dur) + '</span>' : '<span class="pill blue">' + esc(v.ch) + '</span>') + '</div>' +
      '<b style="font-size:15px">' + esc(v.title) + '</b>' +
      '<div class="small muted" style="margin-top:4px">' + esc(v.desc || '') + '</div>' + subNote + sumHtml + (extra || '') + '</div>';
  }
  function backRowHtml(v) {
    return '<div class="vid-backrow"><button type="button" class="btn sm" id="svBack">← 동영상 목록</button><div class="grow"></div>' +
      (v.kind === 'self' ? '<span class="pill teal">자체 제작 · 오프라인 재생 · 외부 이동 0</span>' : '<span class="pill blue">공식 임베드 · youtube-nocookie</span>') + '</div>';
  }
  function controlBarHtml() {
    return '<div class="vid-ctrls">' +
      '<button class="vid-cbtn primary" id="svPlay" type="button" aria-label="재생">▶ 재생</button>' +
      '<span class="vid-time" id="svTime">0:00 / 0:00</span>' +
      '<input class="vid-range" id="svRange" type="range" min="0" max="100" step="0.1" value="0" aria-label="재생 위치">' +
      '<button class="vid-cbtn" id="svSound" type="button" aria-pressed="true">🔊 해설 ON</button>' +
      '<button class="vid-cbtn" id="svFs" type="button" aria-label="전체화면">⛶ 전체화면</button>' +
      '</div>';
  }
  function bindFullscreen(playerEl, btn) {
    function label() {
      var on = (document.fullscreenElement === playerEl) || playerEl.classList.contains('sv-fs-fallback');
      btn.textContent = on ? '✕ 닫기' : '⛶ 전체화면';
      btn.setAttribute('aria-label', on ? '전체화면 닫기' : '전체화면');
    }
    function fallbackOn() {
      playerEl.classList.add('sv-fs-fallback'); document.body.classList.add('sv-fs-lock'); label();
    }
    function toggle() {
      if (document.fullscreenElement === playerEl) { try { document.exitFullscreen(); } catch (e) {} return; }
      if (playerEl.classList.contains('sv-fs-fallback')) { playerEl.classList.remove('sv-fs-fallback'); document.body.classList.remove('sv-fs-lock'); label(); return; }
      if (typeof playerEl.requestFullscreen === 'function') {
        try { var p = playerEl.requestFullscreen(); if (p && p.catch) p.catch(fallbackOn); } catch (e) { fallbackOn(); }
      } else fallbackOn();
    }
    btn.addEventListener('click', toggle);
    document.addEventListener('fullscreenchange', label);
    label();
    return { label: label, unbind: function () { document.removeEventListener('fullscreenchange', label); } };
  }

  /* ═══════════ 방식 ② 자체 제작 Canvas 플레이어 ═══════════ */
  function renderSelfPlayer(body, v) {
    var starts = [], acc = 0;
    v.scenes.forEach(function (s) { starts.push(acc); acc += s.dur; });
    var html = '<div class="vid-player-wrap">' + backRowHtml(v) +
      '<div class="vid-player" id="svPlayer" data-kind="self">' +
        '<div class="vid-stage" id="svStage">' +
          '<canvas id="svCanvas" width="' + W + '" height="' + H + '" aria-label="' + esc(v.title) + ' 애니메이션"></canvas>' +
          '<div class="vid-cover" id="svCover" role="button" tabindex="0" aria-label="재생 또는 일시정지"></div>' +
          '<div class="vid-bigplay" id="svBigPlay" aria-hidden="true">▶</div>' +
        '</div>' + controlBarHtml() +
      '</div>' + descHtml(v) +
      '<div id="svRelated">' + relatedHtml(v) + '</div></div>';
    body.innerHTML = html;
    bindRelated(body);

    var canvas = body.querySelector('#svCanvas'), ctx = canvas.getContext('2d');
    var playerEl = body.querySelector('#svPlayer'), stage = body.querySelector('#svStage');
    var btnPlay = body.querySelector('#svPlay'), btnSound = body.querySelector('#svSound'), btnFs = body.querySelector('#svFs');
    var range = body.querySelector('#svRange'), timeEl = body.querySelector('#svTime'), cover = body.querySelector('#svCover');
    var bigPlay = body.querySelector('#svBigPlay');
    var total = v.dur;
    var st = { t: 0, playing: false, sound: true, raf: null, last: 0, sceneIdx: -1, dragging: false, ended: false };
    var audioCtx = null, nextBeat = 0;

    range.max = String(total); range.step = '0.05'; range.value = '0';
    timeEl.textContent = '0:00 / ' + fmtTime(total);

    function sceneAt(t) {
      for (var i = v.scenes.length - 1; i >= 0; i--) if (t >= starts[i]) return i;
      return 0;
    }
    function draw() {
      var idx = sceneAt(st.t), s = v.scenes[idx], lt = st.t - starts[idx], u = clamp01(lt / s.dur);
      ctx.save(); ctx.clearRect(0, 0, W, H);
      try { s.draw(ctx, u, st.t, lt); } catch (e) {
        BG(ctx, '#eef4ff', '#f7efff'); T(ctx, v.title, W / 2, H / 2, 40, '#1e2a4a', 900);
      }
      ctx.restore();
      return idx;
    }
    function paintTime() {
      if (!st.dragging) range.value = String(st.t);
      timeEl.textContent = fmtTime(st.t) + ' / ' + fmtTime(total);
    }
    function paintButtons() {
      playerEl.classList.toggle('playing', st.playing);
      btnPlay.textContent = st.playing ? '⏸ 일시정지' : (st.ended ? '▶ 다시 재생' : '▶ 재생');
      btnPlay.setAttribute('aria-label', st.playing ? '일시정지' : '재생');
      bigPlay.textContent = st.ended ? '↻' : '▶';
      btnSound.textContent = st.sound ? '🔊 해설 ON' : '🔇 해설 OFF';
      btnSound.setAttribute('aria-pressed', st.sound ? 'true' : 'false');
    }
    function ensureAudio() {
      if (audioCtx || !v.chant) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { audioCtx = new AC(); nextBeat = 0; }
      } catch (e) { audioCtx = null; }
    }
    function beat() {
      if (!audioCtx || st.sound === false || !v.chant) return;
      if (st.t < nextBeat) return;
      nextBeat = st.t + 0.5;
      try {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = 660;
        g.gain.setValueAtTime(0.05, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
        o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.13);
      } catch (e) {}
    }
    function narrate(idx) {
      if (!st.sound) return;
      var s = v.scenes[idx]; if (!s) return;
      speak(s.say, s.lang || v.lang || 'ko-KR', v.chant ? 0.95 : 1);
    }
    function tick(now) {
      if (!st.playing) return;
      var dt = Math.min(0.1, (now - st.last) / 1000); st.last = now;
      st.t += dt;
      if (st.t >= total) { st.t = total; st.playing = false; st.ended = true; paintTime(); draw(); paintButtons(); speakStop(); return; }
      var idx = draw();
      if (idx !== st.sceneIdx) { st.sceneIdx = idx; narrate(idx); }
      beat();
      paintTime();
      st.raf = requestAnimationFrame(tick);
    }
    function play() {
      if (st.playing) return;
      if (st.ended || st.t >= total - 0.02) { st.t = 0; st.sceneIdx = -1; st.ended = false; }
      st.playing = true; st.last = performance.now();
      ensureAudio();
      if (audioCtx && audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) {} }
      var idx = draw(); st.sceneIdx = idx; narrate(idx);
      paintButtons(); paintTime();
      st.raf = requestAnimationFrame(tick);
    }
    function pause() {
      if (!st.playing) return;
      st.playing = false;
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = null; }
      speakStop(); paintButtons();
    }
    function toggle() { if (st.playing) pause(); else play(); }
    function seek(t) {
      st.t = Math.max(0, Math.min(total, +t || 0));
      st.ended = false;
      var idx = draw(); paintTime();
      if (idx !== st.sceneIdx) st.sceneIdx = idx;
      if (st.playing) { st.last = performance.now(); speakStop(); narrate(idx); }
      else speakStop();
    }
    function destroy() {
      st.playing = false;
      if (st.raf) cancelAnimationFrame(st.raf);
      speakStop();
      try { if (audioCtx && audioCtx.close) audioCtx.close(); } catch (e) {}
      audioCtx = null;
      if (fs && fs.unbind) fs.unbind();
      window.removeEventListener('keydown', onKey);
    }

    btnPlay.addEventListener('click', toggle);
    cover.addEventListener('click', toggle);
    cover.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    btnSound.addEventListener('click', function () {
      st.sound = !st.sound; paintButtons();
      if (!st.sound) speakStop();
      else if (st.playing) { narrate(sceneAt(st.t)); beat(); }
    });
    range.addEventListener('input', function () { st.dragging = true; timeEl.textContent = fmtTime(+this.value) + ' / ' + fmtTime(total); });
    range.addEventListener('change', function () { st.dragging = false; seek(+this.value); });
    range.addEventListener('pointerup', function () { if (st.dragging) { st.dragging = false; seek(+range.value); } });
    var fs = bindFullscreen(playerEl, btnFs);
    function onKey(e) {
      if (!document.body.contains(playerEl)) return;
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === ' ' || e.key === 'k') { if (playerEl.contains(document.activeElement) || document.fullscreenElement === playerEl) { e.preventDefault(); toggle(); } }
      else if (e.key === 'ArrowRight') { seek(st.t + 5); }
      else if (e.key === 'ArrowLeft') { seek(st.t - 5); }
    }
    window.addEventListener('keydown', onKey);

    draw(); paintTime(); paintButtons();
    activePlayer = { destroy: destroy, kind: 'self', video: v };
  }

  /* ═══════════ 방식 ① 공식 youtube-nocookie 임베드 플레이어 ═══════════ */
  var ytApiPromise = null;
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('yt-api-timeout')); } }, 9000);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === 'function') { try { prev(); } catch (e) {} }
        if (!done) { done = true; clearTimeout(timer); resolve(window.YT); }
      };
      try {
        var s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        s.onerror = function () { if (!done) { done = true; clearTimeout(timer); reject(new Error('yt-api-error')); } };
        document.head.appendChild(s);
      } catch (e) { if (!done) { done = true; clearTimeout(timer); reject(e); } }
    });
    return ytApiPromise;
  }

  function renderEmbedPlayer(body, v) {
    var html = '<div class="vid-player-wrap">' + backRowHtml(v) +
      '<div class="vid-player" id="svPlayer" data-kind="embed">' +
        '<div class="vid-stage" id="svStage">' +
          '<div id="svYtHost"></div>' +
          '<div class="vid-cover" id="svYtCover" role="button" tabindex="0" aria-label="재생 또는 일시정지"></div>' +
          '<div class="vid-bigplay" id="svBigPlay" aria-hidden="true">▶</div>' +
          '<div class="vid-loading" id="svLoading">유튜브 플레이어를 불러오는 중…</div>' +
          '<div class="vid-fallback" id="svFallback" hidden><div class="msg" id="svFallbackMsg"></div>' +
            '<button class="vid-cbtn primary" id="svFallbackBtn" type="button">⭐ 자체 제작 학습 영상 보기</button></div>' +
        '</div>' + controlBarHtml() +
      '</div>' + descHtml(v) +
      '<div id="svRelated">' + relatedHtml(v) + '</div></div>';
    body.innerHTML = html;
    bindRelated(body);

    var playerEl = body.querySelector('#svPlayer');
    var btnPlay = body.querySelector('#svPlay'), btnSound = body.querySelector('#svSound'), btnFs = body.querySelector('#svFs');
    var range = body.querySelector('#svRange'), timeEl = body.querySelector('#svTime');
    var cover = body.querySelector('#svYtCover'), loading = body.querySelector('#svLoading');
    var fallback = body.querySelector('#svFallback'), fbMsg = body.querySelector('#svFallbackMsg'), fbBtn = body.querySelector('#svFallbackBtn');
    var st = { yt: null, ready: false, playing: false, dragging: false, destroyed: false, timer: null, dur: 0, t: 0, failed: false };

    range.max = '1000'; range.step = '0.1'; range.value = '0';
    timeEl.textContent = '0:00 / 0:00';
    btnSound.textContent = '🔊 소리 ON'; btnSound.setAttribute('aria-pressed', 'true');

    function applyKoCaptions(target) {
      if (!target) return;
      try { if (typeof target.loadModule === 'function') target.loadModule('captions'); } catch (e) {}
      try { if (typeof target.setOption === 'function') target.setOption('captions', 'track', { languageCode: 'ko' }); } catch (e) {}
    }

    function paint() {
      playerEl.classList.toggle('playing', st.playing);
      btnPlay.textContent = st.playing ? '⏸ 일시정지' : '▶ 재생';
      btnPlay.setAttribute('aria-label', st.playing ? '일시정지' : '재생');
      if (!st.dragging && st.dur > 0) range.value = String(Math.round((st.t / st.dur) * 1000));
      timeEl.textContent = fmtTime(st.t) + ' / ' + fmtTime(st.dur);
    }
    function showFallback(msg) {
      if (st.destroyed) return;
      st.failed = true; st.playing = false; st.ready = false;
      loading.hidden = true;
      fbMsg.textContent = msg;
      fallback.hidden = false;
      paint();
    }
    function failMsg() {
      return '이 영상은 지금 앱 안에서 재생할 수 없어요. 대신 앱 안에서 바로 재생되고 외부로 이동하지 않는 자체 제작 학습 영상을 추천해요!';
    }
    function toggle() {
      if (st.failed) return;
      if (!st.ready || !st.yt) return;
      try {
        if (st.playing) st.yt.pauseVideo(); else st.yt.playVideo();
      } catch (e) {}
    }
    fbBtn.addEventListener('click', function () {
      state.source = 'self'; state.open = null; renderList(bodyRef || body, false);
    });
    cover.addEventListener('click', toggle);
    cover.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    btnPlay.addEventListener('click', toggle);
    btnSound.addEventListener('click', function () {
      if (!st.ready || !st.yt) return;
      var on = btnSound.getAttribute('aria-pressed') === 'true';
      try { if (on) st.yt.mute(); else st.yt.unMute(); } catch (e) {}
      btnSound.setAttribute('aria-pressed', on ? 'false' : 'true');
      btnSound.textContent = on ? '🔇 소리 OFF' : '🔊 소리 ON';
    });
    range.addEventListener('input', function () { st.dragging = true; timeEl.textContent = fmtTime((+this.value / 1000) * st.dur) + ' / ' + fmtTime(st.dur); });
    range.addEventListener('change', function () {
      st.dragging = false;
      if (st.ready && st.yt && st.dur > 0) { try { st.yt.seekTo((+this.value / 1000) * st.dur, true); } catch (e) {} }
    });
    var fs = bindFullscreen(playerEl, btnFs);

    loadYT().then(function (YT) {
      if (st.destroyed) return;
      try {
        st.yt = new YT.Player('svYtHost', {
          videoId: v.ytid,
          host: 'https://www.youtube-nocookie.com',
          width: '100%', height: '100%',
          playerVars: (function () {
            var pv = { controls: 0, rel: 0, modestbranding: 1, disablekb: 1, fs: 0, playsinline: 1, enablejsapi: 1, iv_load_policy: 3, origin: location.origin };
            if (v.cc) { pv.cc_load_policy = 1; pv.cc_lang_pref = 'ko'; pv.hl = 'ko'; }
            return pv;
          })(),
          events: {
            onReady: function (ev) {
              if (st.destroyed) return;
              st.ready = true; loading.hidden = true;
              try { st.dur = ev.target.getDuration() || 0; } catch (e) {}
              try { ev.target.cueVideoById(v.ytid); } catch (e) {}
              if (v.cc) applyKoCaptions(ev.target);
              paint();
            },
            onStateChange: function (ev) {
              if (st.destroyed) return;
              st.playing = (ev.data === 1);
              try { if (ev.data === 5) { st.dur = ev.target.getDuration() || st.dur; } } catch (e) {}
              if (v.cc && ev.data === 1 && !st.ccApplied) { st.ccApplied = true; applyKoCaptions(ev.target); }
              paint();
            },
            onError: function () { showFallback(failMsg()); }
          }
        });
      } catch (e) { showFallback(failMsg()); }
      st.timer = setInterval(function () {
        if (st.destroyed || !st.ready || !st.yt || st.failed) return;
        try {
          st.t = st.yt.getCurrentTime() || 0;
          var d = st.yt.getDuration() || 0; if (d > 0) st.dur = d;
          var s = st.yt.getPlayerState();
          st.playing = (s === 1);
          paint();
        } catch (e) {}
      }, 250);
    }).catch(function () {
      ytApiPromise = null;
      showFallback('지금은 유튜브 플레이어를 불러오지 못했어요. 대신 앱 안에서 바로 재생되는 자체 제작 학습 영상을 추천해요!');
    });

    activePlayer = {
      kind: 'embed', video: v,
      destroy: function () {
        st.destroyed = true;
        if (st.timer) clearInterval(st.timer);
        try { if (st.yt && st.yt.destroy) st.yt.destroy(); } catch (e) {}
        if (fs && fs.unbind) fs.unbind();
      }
    };
  }

  /* ── 공개 API ─────────────────────────────────────── */
  function render(body) {
    if (state.open && ALL[state.open]) { openPlayer(body, state.open); return; }
    renderList(body, false);
  }
  function stop() { stopPlayer(); }

  window.StudyVideosTab = {
    render: render, stop: stop,
    _state: state,
    _data: { self: SELF, embeds: EMBEDS, topics: TOPICS, all: ALL }
  };
})();
