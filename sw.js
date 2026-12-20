/* 재민이의 학습 공간 — 서비스 워커
 * 오프라인 캐시 + 새 버전 자동 반영
 * 배포할 때 아래 VERSION 값만 올리면 모든 기기가 새 파일을 받아갑니다.
 *
/* 2026-12-17 (game.html, 82차) — 가방·수납장 순서 바꾸기 / 도구 원래 칸 복귀 / 전등 켜고 끄기 /
 *   움직이는 물건 애니메이션 / 분류 포켓몬 건물 우회 / 침대 누울 때 머리판·베개·이불, 의자 등받이 / 가방류 착용
 *   · 가방(PS.bag)·수납장(PS.storage): 「↕️ 순서 바꾸기」 — 칸 눌러 자리 바꾸기·끌어다 놓기·◀▶ 한 칸 이동, 저장 후에도 유지
 *   · 도구(낚싯대·잠자리채·새총): 꺼낸 칸(originIdx)을 저장해 두었다가 「가방에 넣기」 때 그 칸으로 복귀
 *   · 바이올렛 가방·재료: PS.bagOrder/PS.matOrder 로 보이는 순서 저장
 *   · 전등류: 다가가 「불 켜기/끄기」(실내 가구는 가구 메뉴) — 발광+빛무리, 켜짐 상태 저장(PS.lampOff 포함)
 *   · 움직이는 물건: 시계 초침·분수 물줄기·모빌·TV 화면·전등 불빛만 회전/이동/색으로 단순 애니메이션
 *   · 분류 포켓몬: 목표점을 건물 밖 걸어갈 수 있는 칸으로 보정 + 0.6초 정체 감지로 경로 재탐색 + 길찾기 한도 확대
 *   · 침대: 머리를 머리판·베개 쪽으로, 이불을 펴서 덮음 / 의자·소파: 등받이에 등 대고 앞을 봄(회전 4방향 모두)
 *   · 가방류(힙색·럭색·피크닉백·캐리어·파우치…)도 착용 슬롯으로 인식
 */
/* 2026-12-17 (mario.html) — 마리오 RPG 시작 전 입장 코드 게이트 · 마스터 코드 비노출 · 설정 튕김 수정
 *   · 시작 전 게이트: 마스터 코드 → 마스터 저장 공간, 그날의 학습 코드(JM-MMDD-XXXX, 포코피아와 같은 코드)나
 *     보호자 4자리 코드 → 재민이 저장 공간. 코드를 넣기 전에는 게임이 시작되지 않는다.
 *   · 마스터 코드가 설정 화면 안내문(placeholder)에 그대로 보이던 것을 없애고 입력란을 가렸다(type=password).
 *   · 게임 중 설정 ⚙ 을 누르면 설정 모달만 열리고, 닫으면 보던 필드·월드맵·일시정지로 그대로 돌아온다
 *     (닫기 탭이 아래 메뉴를 누르지 않게 0.32초 입력 잠금, 일시정지 카드 밖으로 삐져나오던 메뉴 수정,
 *     「타이틀로」는 한 번 확인을 묻는다).
 *   · sw.js: 주석 블록이 닫혀 서비스 워커가 아예 등록되지 않던 주석 짝(열고 닫기)이 맞지 않던 문법 오류를 바로잡았다.
 */
/* 마리오 맵 버그 수정 + 학습 연동 재미 기믹 (2026-12-17 23:30, mario.html) — 마리오 · 루이지 2D RPG
 *   · 12구역 전수 검수(MARIO.mapAudit)에 '파이프·블록에 가려 못 먹는 코인 0' · '도달 불가 공간 0' ·
 *     '설 틈이 좁은 공간 0' · '공중에 뜬 코인 0'을 추가하고, 12구역 전부 0건으로 맞췄다.
 *   · 계단·언덕의 낮은 발판(지면에서 72px 미만)을 없애 바닥을 막던 막힌 공간을 제거,
 *     ?블록 아래 머리 여유 84px, 새 장치·발판이 블록을 가리면 그 블록은 다른 자리/제외 처리.
 *   · 학습 연동 기믹: 3연속 정답 '피버/무적 스타 대시'(9초 무적·적 돌파·코인 폭포),
 *     문제로 여는 별의 스위치(시소·도르래 다리가 위에서 내려옴) · 비밀 스프링(하늘섬) · 대포(절벽) ·
 *     별의 문(90초 제한시간 퀴즈 방), 깜짝 퀴즈 도전자(3문제 승부), 오답이 후반에 다시 나오는 리벤지 ?블록.
 *   · 스페셜 스타 코인 구역마다 3개(전체 36개): 루이지 하이점프 전용 발판 · 대포 너머 절벽 · 별의 문
 *     퀴즈 방. 12·24·36개에 보상(코인·BP·최대 HP·배지), 저장 공간(재민이/마스터)별로 따로 남는다.
 *   · 파워업 변신 3종(문제 보상): 파이어(불꽃 자동 발사) · 거대화(적·장애물 돌파) · 프로펠러(공중 A 3단 상승).
 *   · 마리오↔루이지 태그(C·T, 터치 T 버튼) — 루이지 하이점프(1012 vs 820)로만 닿는 지름길/스타 코인,
 *     보스전 정답 뒤 브라더스 합동 필살기. 클리어 훈장(노히트·올정답·스타 코인 3/3),
 *     결승 깃발을 높이 잡는 만큼 좋은 칸이 나오는 보너스 룰렛.
 *   · 구역별 테마 환경: 얼음 미끄럼(8) · 바람(2·4) · 용암 분출(6·11·12) · 트램펄린(1·7) ·
 *     달 중력(10) · 무너지는 발판(5·9) · 밀물 파도(3).
 *   · 점프가 첫 프레임에 -600으로 잘리던 버그(가변 점프 높이·루이지 하이점프·스프링 탄력이 모두 죽던 원인) 수정.
 *   · 도움말: 타이틀·일시정지 '🎮 재미 기믹 도움말', '만든 이야기' 새 요소 반영, 필드 HUD(기믹·연속 정답·
 *     피버·변신·스타 코인·훈장), 월드맵 카드(스타 코인 n/3·훈장 n/3·기믹), 엔딩 도감·설정에 스타 코인/훈장 표시.
 *   · 12구역·구역별 과목 고정·14일 비중복·2배 풀이시간·10종 멀티 엔딩·재민이/마스터 저장 분리는 그대로.
 */
/*
 * 74차 — 화면 v74: 서브섬 20곳 자연 배경 전면 개편(섬 모양·색·해변·구릉·오솔길·개울,
 *   섬마다 다른 꽃·나무·작물·바위·버섯·산호·광석·소품, 섬 대표 포켓몬 서식).
 *   지형 청크 대기열 정리 버그(T_QUEUE 재할당 → 매 프레임 예외) 수정.
 * 70차 — 화면 v70: (1) 포코피아 시작 시 '예전 3D 모델' 깜빡임 완전 차단
 *   · 원인: buildPlayer 가 절차(구형) 모델을 숨겨도 initStage 끝의 applyDittoForm 이 그 children 의
 *     visible 을 곧바로 true 로 되돌려, GLB 주인공이 도착할 때까지(모바일에서 수 초) 구형 모델이 서 있었다.
 *   · 이제 절차 모델 노출은 procHide() 한 곳에서만 정하고(HERO_PROC), applyDittoForm·옷/머리색 바꾸기
 *     (rebuildPlayerLook)도 그 값을 따른다. GLB 가 오는 동안에는 발밑 그림자만 보이고,
 *     정말 못 받았을 때(10초×2회 재시도 뒤)만 구형 모델로 되돌린다.
 *   (2) 앱이 스스로 새로고침하지 않는다(자동 reload 0회)
 *   · 새 워커 활성화·controllerchange 때 location.reload() 를 걸던 것을 없애고 '알림'만 띄운다
 *     (부팅 때 2번씩 새로고침되어 화면이 나왔다 들어갔다 하던 원인).
 *   · 클라우드 저장본 복원·초기화 표식 반영도 새로고침 없이 첫 화면에서만 적용하고,
 *     화면이 넘어간 뒤에 도착하면 다음 실행 때 반영한다(방금 넣은 입장 코드가 날아가지 않게).
 *   · 마스터 저장 전환은 표시를 남긴 뒤 한 번만 새로고침하고, 전환 직후에는 타이틀 없이 바로 들어간다.
 * 박물관 전시물 팝업(2026-12-15, 화면 v71) — 전시물 앞에서 「전시 둘러보기」를 누르면 그 전시물의
 *   그림과 이름·분류·도감번호·서식·시기·희귀도·설명·기증일이 담긴 팝업이 뜬다. 빈 전시대는 기증 안내,
 *   관장 대화는 목록.
 * 박물관 2D 도감 일러스트(2026-12-15, 게임 화면 v72) — 전시물 그림을 게임 3D 모형 스냅샷·캔버스 도형에서
 *   웹·백과사전 도감 화풍의 2D 일러스트로 전부 바꿨다. assets/museum/*.webp 284장(정사각 600px, 카드지색
 *   배경, 합계 약 8MB) — 곤충 91 · 식물 80 · 해양생물 74 · 화석 24 · 유물 15. 지역 이름이 붙은 변종
 *   (북방호랑나비 등)은 같은 종의 기본 그림을 쓴다. 팝업은 그림과 같은 카드지 바탕에 얹고, 파일을 못 받으면
 *   그림문자로 대신한다. 이 목록은 서비스워커가 본 목록을 받은 뒤 이어서 미리 담는다.
 * 포켓몬 4감정 울음(2026-12-15 12:50) — 전국도감 1,025종에 기쁨·당황·슬픔·분노 울음 4종씩(4,100개).
 *   · 포코피아 대화는 4감정이 돌아가며 나오고(직전 감정 제외), 바이올렛 배틀은 상황에 맞는 감정으로 운다.
 *   · 감정 파일은 assets/cries/<도감번호>_{joy,flustered,sad,angry}.mp3, 목록은 assets/cries/index.json(v64).
 * 페이퍼 마리오(2026-12-15 11:50) — 마리오·루이지 캐릭터를 원작 「페이퍼 마리오」 2D 종이
 *   스프라이트로 교체(대기·걷기·달리기·점프·피격·승리 전 자세, 방향 전환은 종이 넘김).
 * 페이퍼 마리오 전 캐릭터 통일(2026-12-15 15:30) — 피치·키노피오(빨강/파랑)·루마·적 7종·보스 12종까지
 *   전부 원작 「페이퍼 마리오」 종이 아트워크(assets/mario/pm2_*.webp 17종, 296KB)로 바꿨다.
 *   · 타이틀·필드·대화창 초상화·전투 어디서나 같은 종이 화풍. 방향 전환은 종이 접힘, 이동·점프·피격은
 *     종이가 휘어지는 비틀림, 모든 자세에 종이가 떠 있는 얇은 그림자(PAPERCUT).
 * 그림·도표(2026-12-15 00:30) — 학습·게임 문제의 그림을 새 생성기로 바꾸고 답 노출을 없앴다.
 *   · 문제은행 53,202문항의 그림 3,470개·도표 1,770개를 전수 검사 — 분수 막대에 찍히던 합(6/10),
 *     소수 덧셈 수직선의 정답 위치, 발문과 다른 곱셈 묶음 수, 그릴 수 없는 삼각형 각도를 바로잡았다.
 *   · 직각삼각형·이등변삼각형·정삼각형·직사각형·정사각형·평행사변형·마름모·사다리꼴·정다각형·원/반원/부채꼴·
 *     직육면체·정육면체·각기둥·각뿔·원기둥·원뿔·구를 발문의 치수·각도 그대로 그린다(직각·평행·같은 변 표시 포함).
 *   · 개념 도해를 문제로 낼 때는 정답 글자를 ? 로 가린다(35개 도해).
 *   · 게임 퀴즈 모달도 같은 생성기를 쓰고, 게임 내장 문제은행에 그림·도표 문항 81개를 더했다(773 → 854).
 * 60차 — 화면 v60: 동숲 스타일 '모눈 칸' 방꾸미기 + 탁자 위 물품 저장 버그 근본 수정.
 *   · 방꾸미기를 누르면 방 바닥에 모눈종이(칸 0.5m, 방 11×9m=22×18칸)가 깔리고, 가구마다 실제 메시를 재서
 *     차지하는 칸수(예: 탁자 3×2=6칸, 침대 4×2=8칸)를 발밑 윤곽선과 표로 보여 준다.
 *   · 칸을 누르면 그 칸으로 옮겨지고, 방향 버튼(또는 방향키)으로 한 칸씩 밀기·당기기, 🔄 로 90° 회전(칸수도 함께 회전).
 *     놓을 수 없는 칸(벽·문 앞·다른 가구·사람)은 빨간색으로 보여 준다.
 *   · 탁자·수납장처럼 위에 올릴 수 있는 가구를 고르면 상판에 칸 모눈이 나타나고, 그중 놓을 칸을 직접 골라 올린다.
 *   · 모드가 풀리지 않아 여러 가구를 계속 놓을 수 있고, '방꾸미기 종료'를 누르면 모눈·UI가 사라지고 그대로 저장된다.
 *   · 탁자 위 물건이 다음 플레이에 바닥으로 내려오던 원인은 저장 실패였다 — 배치 물품의 3D 메시↔레코드 순환 참조로
 *     JSON.stringify 가 오류를 내고(THREE toJSON 이 먼저 돌아) 저장이 조용히 통째로 실패했다. 이제 순수 데이터 사본
 *     (jsonSafe)으로 저장해 탁자 위 높이·칸 위치·받침 가구까지 그대로 복원된다(클라우드/내보내기 스냅샷도 정상화).
 * 59차 — 화면 v59: 폭포 20곳 연결부·평지 물길 전수 수정 + 포코피아·바이올렛 HUD 2열 젤리 버튼.
 *   · 폭포 물막을 새로 계산: 턱에서 개울 끝과 같은 폭·같은 높이로 시작해, 높이마다 그 자리 지형면과
 *     자유낙하 곡선 중 앞선 쪽을 따라 내려가고, 아래 끝은 물가 수면에 정확히 닿아 0.10m 잠긴다.
 *   · 개울·아래 물길 수면을 지형면+6cm에 붙여(뜬 물/묻힌 물 0건) 바다·호수와 같은 높이로 들어가 끝난다.
 *   · 아래 물가가 5.5칸 넘게 멀면 물막을 그 먼 곳까지 늘리지 않고(20m 평평한 물판) 아래 물길로 흘린다.
 *   · 물보라를 흐름과 직각으로 세우고(대각선에서 얇은 조각으로 보이던 버그), 단단한 흰 도넛 대신
 *     부드러운 물보라 원판으로 바꿨다. 물가 바위·갈대는 절벽면·물속에 뜨지 않게 접지를 검사한다.
 *   · HUD: 포코피아 12개·바이올렛 13개 버튼을 2열 젤리/쿠션 버튼(아이콘+이름표, 파스텔 5색,
 *     누르면 쏙 들어가는 3D 애니메이션)으로 개편. 조사 버튼과 겹치지 않게 자리 조정.
 * 문제은행(2026-12-14 22:50) — 52,847문항 전수 결함 수정 + 해설 보완.
 *   · ‘~보다 먼저 일어난 일’ 역사 문항 150개 연대 검증·유일정답화, 부등호 문항 267개 복수정답 제거,
 *     답 노출(영어 빈칸·국어 빈칸·용어 설명) 30여 문항 수정, 보기 중복·표기 오류(1x, +-1, x^0)·조사 오류 정리,
 *     해설 없는 285문항에 학년 눈높이 해설 작성(가짜 지문 8문항은 삭제), 교육청·학평 국어 14문항 신규 추가.
 * 문제은행 2차(2026-12-14 23:20) — 구 교육과정 공개 기출 유형을 2022 개정으로 현행화한 253문항과 해설 추가,
 *   역사 선후 문항 137개 해설을 연대(연·월) 근거로 다시 씀(정답이 둘이던 5문항은 발문·보기 교체),
 *   해설이 정답만 알려 주던 기출 37문항(초4~중1 국어·초4 수학)에 근거 해설 작성, 문항 id 중복 12건 정리.
 * 급여 계산기(2026-12-14) — 탭1 '주 근로시간' 표시 수정: 생활관리원(일근직+격주토요) 48.70h → 44.00h
 *   (격주 토요일 1일의 2주 평균 = 1일 소정 ÷ 2 로 계산. 화면 코드 payroll.html 만 변경, 금액 변화 없음).
 *   · 최저임금 산입액에 식대(비과세 포함)·방화수당 포함 — 최저임금법 제6조 제4항(2024.1.1. 전면 시행)에 맞춤.
 * 58차 — 화면 v58: 폭포 턱 경계·2·3단 고지대 조경·HUD 순서·라프라스 뱃노래·가공 통일.
 *   · 폭포 턱: 물막 첫 줄이 턱에서 0.15m 앞에서 시작해 생기던 흙마루(끊긴 물)를 없애고,
 *     개울 끝이 턱을 둥글게 넘어가게(넘어가는 물결) 이어 물막이 그 위에서 시작하게 했다(20곳).
 *   · 2·3단 고지대: 바다+2.6m 이상 평탄면에 나무·바위·꽃·풀덤불을 고르게(기존 InstancedMesh 재사용).
 *   · HUD: 오늘의 미션·월드맵 버튼을 가방 바로 밑으로, 나머지는 제작·기술·달리기·변신·사진 순서로 정리.
 *   · 뱃노래: 마디 수가 배열로 남아 선율·코드가 통째로 빠지던 버그 수정, 배경음이 꺼져 있어도
 *     '뱃노래 듣기'·출항 때는 들리게(설정 값은 그대로).
 *   · 가공: 그 포켓몬의 집(집 안·집 앞)에서만 — 길·들판 대화에서는 안내만 하고 창을 열지 않는다.
 *
 * 57차 — 화면 v57: 폭포 20곳(메인섬 10·서브섬 10)을 전면 보완.
 *   · 위쪽 수원을 물결 윤곽의 둥근 호수/웅덩이로 만들고(물가 돌·갈대·수련), 그 웅덩이에서
 *     부드럽게 굽이치는 개울 → 절벽 턱 → 절벽 물막 → 아래 바다·강·호수까지 한 줄기로 잇는다.
 *     물길 바닥을 수면 바로 아래로 맞추고 둑을 만들어 흙에 묻히거나 공중에 뜨는 구간을 없앴다.
 *   · 메인섬은 10방위마다 하나씩(자연 절벽이 없는 방위는 동숲식 둥근 폭포 언덕), 서브섬은
 *     20개 섬 중 월드맵 전체에 고르게 10개를 골라 섬 바깥쪽 넓은 해안에 폭포를 세웠다.
 *   · 개울 끝이 절벽 틈 위로 걸치면 단단한 땅의 마지막 지점을 새 턱으로 삼아 물이 뜨지 않게 보정.
 *   · 폭포오르기 20/20, 월드맵 파란 폭포 표식 20곳 반영, 폭포 메시 10개로 합쳐 성능 유지.
 *   · 괴력(폭발·건축·분쇄)·자석(수납·발전)·액체흡입(먹보·급수·재배·어지르기) 특기 확장 —
 *     타입 조건과 함께 실제로 배울 수 있는 포켓몬이 각 177·67·241종으로 늘었다.
 *
 * 56차 — 화면 v56: 포켓몬 울음 1,982개를 애니풍 성우 연기로 전면 가공(포먼트·비브라토·공명·리미팅,
 *   소형 1.19~1.24 / 대형 0.80~0.85, −15 LUFS). 울음 URL 버전 CRYV 56.
 * 51차 — 화면 v51: 집·건물에 기본 배치된 가구(침대·탁자·의자·수납장·책상·소파 등)도
 *   사용자가 놓은 가구처럼 「🪑 옮기기·돌리기」로 밀기/당기기/90° 회전/치우기(가방으로 회수) —
 *   기본 가구를 Group 으로 묶어 통째로 움직이고, 자리·각도·치운 상태를 저장(재접속 유지).
 *   · 배치 물품 3D 디테일 전수 강화 — 가전(냉장고·세탁기·에어컨·선풍기·토스터·포트·커피머신·노트북·모니터·스피커),
 *     욕실(욕조·세면대·변기·샤워기·수건걸이·거울), 운동기구(아령·런닝머신·실내자전거·요가매트·트램폴린),
 *     탈것·가방·낚시/채집/원예 도구·장식·음식까지 실루엣·색 대비를 살린 애니풍 3D(재질·지오메트리 공유).
 *   · 계단은 실제로 오를 층이 있을 때만(1층 단층 건물엔 없음) + 바닥 시작 단·디딤판 아래 채움·
 *     옆널·난간·받침 덮개·위층 개구부까지 이어지게(포코피아·바이올렛 양쪽).
 *   · 포코피아 NPC 상주 건물(안내소·나모상점·의상실·박물관 등)은 외형·색칠·가구 이동/치우기·꾸미기 금지
 *     (우리 집·주민 집만 허용). 바이올렛은 건물·인테리어 변경 자체를 잠금.
 *   · 바이올렛 오렌지 아카데미 오른쪽에 따로 떨어져 있던 기둥 탑을 왼쪽으로 옮겨 좌우 대칭으로 합침.
 * 50차 — 화면 v50: 서비스워커 캐시에 갇혀 예전 화면(v48)이 남는 문제의 탈출구 —
 *   설정(⚙️)에 「🔄 최신 버전 새로 받기 (저장 데이터 유지)」 버튼. 누르면 서비스워커 해제 +
 *   CacheStorage 전체 삭제 후 game.html?v=시각 으로 강제 새로고침(localStorage 게임 저장은 그대로).
 *   · 클라우드(Apps Script) 동기화 타임아웃 12초/15초 → 25초/30초, 실패 이유(시간 초과·네트워크) 표시.
 *   · 가방 → 「📦 수납장에 넣기」 수량 창(1·5·10·30·전부) 재확인.
 * 49차 — 화면 v49:  뿌요테트 일시정지(⏸) · 덩쿠림보 박사의 재건 기록(집·다리·가구·토목을 몇 일차에) ·
 *   쿨타임은 10번 사용에 1번·진화(★)마다 길어짐 · 폭포오르기 모양(18_waterfall) 복구 + 자연 배경 3D 폭포와 거슬러 오르기 ·
 *   도약 ★높이별 단계 고지대 · 가공 창은 그 포켓몬 것만 + 분쇄 특기의 과일 염료(페인트)와 물품·건물 칠하기 ·
 *   분류 포켓몬 3마리 + 분류/가공/어지르기 학습문제 · 나옹이·모으령 그림 표시와 NPC 가림 방지 ·
 *   분류 포켓몬 길찾기(BFS)로 건물 갇힘 해결 · 과일·야채 99 스택 · 포코피아 체력(HP)을 기력 200으로 통합 ·
 *   실내 가구 밀기/당기기/90° 회전 · 테이블 위 소품 배치 선택 · 수납장 여러 종류 한꺼번에 넣기 ·
 *   우편함 읽은 편지 삭제 · 포켓몬 대화 반경 축소·줍기 우선.
 * 48차 — 화면 v48: 첫 화면(모험/과목 선택)에 바이올렛 방향 선택 패드(#v3-pickdir)가 떠 있던 문제 수정 —
 *   패드를 document.body 대신 바이올렛 stage(#v3-stage) 안에 absolute 로 붙이고,
 *   stage 가 숨거나 게임 화면이 아니면 그리지 않고 즉시 숨김. 포코피아(#p3-pickdir)도 같은 보호,
 *   게임 종료·홈 복귀(NAV.home·quitToModes)·화면 전환(UI.go)에서 두 패드를 무조건 숨김.
 * 47차 — 화면 v47: 기기 간 저장 데이터 내보내기·불러오기(파일 .json · 백업 코드 PKST1) +
 *   클라우드 자동 동기화(구글 Apps Script 웹앱) — 「저장하기·저장하고 나가기」에서 전체 저장 키 업로드,
 *   게임을 열 때 더 새 저장본이면 자동 복원, 기존 컴퓨터 저장본(poko3d·violet3d, localTs 없음)은 보호,
 *   기기 간 하루 2시간 합산(syncTime)도 같은 클라우드 주소를 기본으로 사용.
 * 문제은행 전수 점검(2026-12-11) — 52,556문항 전 과목 무정답·복수정답 점검·보완,
 *   게임 내장 문제 보완, 문제은행 파일만 갱신(화면 코드 변화 없음).
 * 45차 — 화면 v45: 포코피아 도감 1,025종 전체(번호순) · 도감 검색 입력 수정 · 분류 포켓몬 대화 ·
 *   창백카츄 야생 스폰 · 피크닉 주인공 2D(리코·로드·도트) 복원 · 기술 습득 '위력' 문구 제거 ·
 *   분류 더미(모인 물건) 3D 복구·한꺼번에 줍기 · 의자 앉기/침대 눕기 자세 정확화 ·
 *   포켓몬·NPC 전원 건물 회피 + 상·하·좌·우 방향 대상 선택 · 문제은행 채점키/중복보기 정리.
 * 44차 — 화면 v44: 나모상점 나옹 목소리(말 걸 때부터 npc_meowth_*), 모자·가방·안경 3D 착용,
 *   어지르기 1마리·1/3 속도·대화, 분류 2마리 스폰, 배틀 패배 울음 톤다운 제거.
 * 42차 — "고쳤는데 폰에서 계속 예전 소리·예전 화면"의 근본 해결:
 *   · game.html · study.html · index.html · js/*.js · assets/cries/* 는 **Network-First**.
 *     → 인터넷이 되면 항상 서버의 최신 파일을 먼저 받아 쓰고, 오프라인일 때만 캐시를 쓴다.
 *   · 울음 파일은 ?v=42 쿼리까지 캐시 키에 넣어 새 파일로 받게 한다(43차에서도 울음 파일은 그대로).
 *   · 설치는 skipWaiting, 활성화는 clients.claim — 새 워커가 바로 이 페이지를 맡는다.
 * 64차 — 화면 v64: 재민이 · 마스터 코드 **저장 공간 완전 분리**.
 *   · 마스터 코드로 들어온 탭은 모든 저장 키를 'master:' 이름공간에 따로 쓴다
 *     (포코피아·테라 배틀·퍼즐·오늘의 미션·문제 이력·설정까지 전부).
 *     재민이(입장 코드)는 예전 키 그대로 — 기존 진행이 1바이트도 바뀌지 않는다.
 *   · 클라우드도 jaemin-main / master-main 두 칸으로 나뉜다(마스터에서 재민이 칸은 안 건드림).
 *   · 마스터 표시는 sessionStorage 에만 — 새로고침해도 마스터 저장 그대로, 탭을 닫으면 재민이 저장으로.
 *   · 설정의 「지금 저장 공간」에서 서로 바꿀 수 있고, 「재민이 진행을 마스터로 가져오기」로 한 번 복사된다.
 * 63차 — 화면 v63: 폭포 20곳 360도 전수 점검 · 물-지형 밀착 · 연못/바다 합류부 색 그라데이션.
 * 65차 보완(v67) — 초기화 표식(__resetAt)이 클라우드·백업에 따라가지 않게(한 번 반영하면 끝).
 * 65차 — 화면 v65: 초기화를 코드별로(재민이/마스터 각자) · 초기화 시 그 클라우드 슬롯도 함께 비움 ·
 *        마리오(mario.html)에도 마스터 코드·저장 공간 분리·코드별 초기화 추가.
 * 마리오 12구역(2026-12-15 13:40) — 마리오(mario.html)를 12구역 장편으로 넓혔다.
 *   · 6구역 → 12구역: 7 구름 하늘 왕국 · 8 수정 얼음 동굴 · 9 유령 저택 · 10 별빛 우주 성역 ·
 *     11 용암 마왕성 심층 · 12 다크 쿠파 최종 성역. 곳곳에 새 배경(구름·얼음·유령·우주·용암·보이드)과
 *     새 보스 6종(구름 여왕 미스트·얼음 유령왕 프로스트 부끄·망령 보운·아스트로 주니어·마그마 쿠파·다크 쿠파).
 *   · 구역마다 전담 과목을 고정(국어·수학·영어·과학·사회·역사 5과목을 돌아가며) — 그 구역에서는 설정한 학년의
 *     그 과목 문제만 나온다. 필드·배틀·문제 창에 전담 과목을 표시.
 *   · 같은 문제는 14일(2주) 안에 다시 나오지 않는다(문제 id/해시+시각을 저장 공간별로 기록,
 *     그 학년·과목을 14일 안에 다 풀었을 때만 가장 오래된 문제부터 다시 냄).
 *   · 문제 풀이 제한시간을 정확히 2배로(점프·브라더스 12→24초, 블록 14→28초, NPC 16→32초,
 *     반격 10→20초, 기본 12→24초, 미니게임 32→64초·95→190초).
 *   · 마스터/재민이 저장 공간 분리는 그대로 — 새 문제 기록도 저장 공간별로 따로 쌓인다.
 * 마리오 10종 멀티 엔딩 + 엔딩 도감 (2026-12-15 17:30, 화면 v72) — 마리오(mario.html)
 *   · 12구역을 모두 클리어하면 이번 모험의 기록으로 10종 중 한 엔딩을 고른다(우선순위 판정,
 *     이미 본 엔딩은 건너뛰고 다음 엔딩). 엔딩마다 배경·소품·캐릭터 배치·대사·연출이 다르다.
 *   · 모험 기록: 과목별 정답/오답, 최대 콤보, 강타(EXCELLENT), 완벽 방어, 브라더스 어택,
 *     위기(HP 30% 이하) 승리, 전투 패배, 낙하, 보물상자(구역별 2~3개, 이름 있는 보물), NPC 대화.
 *   · 타이틀 「📖 엔딩 도감 (N/10)」에서 해금/미해금(힌트·지금 기록) 확인, 해금한 엔딩은 다시 재생.
 *   · 해금은 모험 저장과 함께 재민이/마스터 저장 공간별로 따로 남고, 새 모험에서도 유지된다.
 * 마리오 구역 장편 맵·미션·미니게임 (2026-12-16, 마리오 mario.html) — 마리오 · 루이지 2D RPG
 *   · 스테이지(12구역) 1개당 맵을 이전 판의 약 2.1배 길이로 늘렸다(3,620~4,280px → 7,760~9,520px).
 *     6개 지구(계단·다층 갈림길·점프 발판·공중 다리)를 구역마다 다른 순서로 놓고, 구덩이 5곳,
 *     중간 체크포인트 깃발 3개(떨어져도 그 자리에서 다시 시작), ?블록 8~9개, 코인 134~176개.
 *   · 보물상자 35개(id c1_0 …)·NPC 25명(id n1_0 …)의 개수와 id, 멀티 엔딩 조건은 그대로 두고 자리만 긴 맵에 맞춰 옮겼다.
 *   · 구역별 서브 미션 5종: 숨은 별 조각 3 · 봉인 스위치 2(둘 다 켜면 봉인 다리가 열린다) ·
 *     그 구역 몬스터 3마리 처치 · NPC 퀴즈 돕기 · 미니게임 클리어. 보상은 코인·BP·체력 회복·경험치,
 *     5개를 모두 끝내면 「구역 완전 정복」 보너스(+2 BP·코인 50·체력 가득). 진행은 모험 저장에 구역별로 남는다.
 *   · 미니게임 2종 → 6종: 정답 블록 점프 · 제한시간 퀴즈 콤보 · 코인 러시(타이밍 점프) · 순서 기억(기억력) ·
 *     폭탄 피하기 · 과녁 맞히기. 구역마다 3종씩 번갈아 고를 수 있고, 미니게임 문에서 골라 들어간다.
 *   · HUD에 구역 미션 체크리스트(✔/◻)와 진행 수, 월드맵에 미션 진행(🎯 미션 n/5 · 전체 n/60) 표시.
 *   · 전투·공격 학습문제 규칙(구역 전담 과목, 같은 문제 14일 비중복, 문제 풀이 시간 2배)은 그대로.
 *
 * ── 74차 (화면 v74 · v-20261216-1500) ─────────────────────────────
 *   (1) 포코피아 집 확장 — 1층 현관(앞)을 뺀 좌·우·뒤 3방향에 방을 하나씩(왼쪽 → 오른쪽 → 뒤쪽)
 *       붙인 뒤에야 2층으로 올라간다. 예전 저장본(2·3층)은 세 방을 지은 것으로 보고 그대로 이어 준다.
 *       방은 실내에도 실제로 지어져 문(2.2m)으로 드나들고, 방마다 가구·조명·바닥색이 다르다.
 *   (2) 안내소 임무 — 조건(재료·레벨·코인)을 다 채우면 곧바로 「학습문제 풀고 확장/건설하기」로 바뀌고,
 *       문제를 맞히면 그 자리에서 집이 증축되거나 다리가 실제로 놓인다(공사 대기 없음).
 *   (3) 바이올렛 피크닉 — 데려온 포켓몬이 앞 소리가 끝난 뒤 0.9초 쉬고 한 마리씩 차례로 운다(♪ 표시),
 *       주인공과 포켓몬은 한 줄로 나란히 서서 자리가 겹치지 않는다.
 *   (4) 은(은광석) — 바위 채굴 11%·구리광석 2개 가공·물물교환·풍선·상점으로 얻을 수 있고,
 *       은 낚싯대·잠자리채·새총을 실제로 만들 수 있다(실도 천으로 만든다).
 */
/*
 * 박물관 보완(2026-12-16, 게임 화면 v75) — (1) 박물관에서 나갈 수 없던 문제: 문 앞(남쪽 통로)에 서면
 *   전시대가 더 가까워 '전시 둘러보기'가 먼저 떠 '나가기'가 나오지 않았다 → 문 앞이면 '나가기'를 가장 먼저 준다.
 *   화석·광물관 가운데 전시대도 문 앞 통로를 비켜 방 안쪽으로 옮겼다.
 *   (2) 꽃을 기증할 수 없던 문제: 가방의 꽃은 cat '꽃' 으로 들어오는데 기증 필터가 '식물'만 봐서 전부 빠졌다
 *   → 꽃·수생식물·작물·허브·다육식물·풀까지 식물관으로 기증된다.
 *   (3) 전갈·돌고기 그림이 허접했던 문제: 그림이 아예 없어(민물고기 23·전갈·벌·타란튤라 3종 누락) 옛 대체 그림이 떴다
 *   → assets/museum 에 fis001~023·stg001~003 26장을 추가(누적 310장, 누락 0).
 * 마리오 미니게임 4종 학습문제(2026-12-16, mario.html) — 코인 러시·순서 기억·폭탄 피하기·과녁 맞히기에
 *   보너스 학습문제를 게임 규칙으로 넣었다(피버 타임·단계 열기·폭탄 제거 실드·문제 과녁). mario.html 만 바뀌었다.
 */
/*
 * 영어 두 줄 대화 176문항·중·고 읽기 지문 10편 보완(2026-12-16, 화면 변화 없음)
 *   (1) ‘다음 대화에서 (__)’ 176문항을 A/B 두 줄 대화로 재작성 — 대화는 p에 두 줄로 넣고,
 *       발문의 [상황] 표시는 유지해 문항 틀 다양성을 보존했다.
 *   (2) 중1~고3 영어에 섞여 있던 초등 지문 10편(자전거·물·Tom·Jihun·Mina·social media·안전띠·로봇·제주·수면)을
 *       학년 수준에 맞는 새 지문과 문항·해설로 교체(126문항: 중1~3 각 25, 고1~3 각 17).
 *   (3) study.html: 지문·대화의 줄바꿈이 두 줄로 보이도록 .q .stem>span:nth-child(2) 등에 white-space:pre-line 추가.
 */
/*
 * 78차 — 화면 v78: 포코피아 실내외 인테리어 물품을 '실제 치수'로 다시 만들었다.
 *   (1) 크기: 주인공 키 1.46m 기준의 실제 생활용품 치수 — 침대 2.01m·냉장고 1.8m·책장 1.81m·
 *       옷장 2.06m·소파 1.85m·탁자 1.22×0.74×0.73m·의자 좌판 0.44m·욕조 1.68m·가로등 2.54m.
 *       예전(51차) 모형은 실제의 55~65%라 주인공 옆에서 장난감처럼 보였고, 집에 기본으로 놓인
 *       붙박이 가구(침대 1.9m·탁자 1.5m)와도 크기가 따로 놀았다. 이제 같은 자로 맞춘다.
 *   (2) 외형: 단순 상자·원기둥 대신 부품·색 대비·질감을 살린 모형 — 책장엔 책등 그림, TV·모니터엔
 *       화면 그림, 시계판·액자 그림, 이불 접은 단·베갯잇, 냉장고 2도어 손잡이, 세탁기 유리 도어,
 *       가스렌지 버너·오븐 불빛, 변기 물탱크·시트, 욕조 테두리·수면, 런닝머신 콘솔, 자전거 바퀴살·
 *       체인가드, 실내자전거 플라이휠 등. 모든 물품은 바닥(y=0)에 딱 닿게 한 번 정리한다.
 *   (3) 자리 차지: 놓은 물품의 발자국(모눈 칸)이 실제 크기에서 나온다(침대 2×4칸·소파 4×2칸·
 *       냉장고 1×2칸·의자 1×1칸). 화면 v78·모눈 0.5m 그대로. 실외 설치도 실제 크기만큼 땅을 막는다.
 *   (4) 호환: 예전 저장 배치가 새 크기에서 겹치면 겹친 만큼만 조용히 비켜 놓고(decoHealSizes),
 *       벽걸이 액자·시계 높이와 바닥에 세우는 전신 거울 높이를 이름별로 다시 맞춘다.
 *       60차 모눈 방꾸미기·탁자 위 배치·77차 빈 방·앉기/눕기 자세는 그대로 동작한다.
 *
 * ── 79차 (화면 v79 · v-20261217-0720) — 집 층별 가구 배치 분리 ──────────────
 *   (1) 1층에 놓은 가구가 2층·3층·지하에도 그대로 보이던 문제를 고쳤다. 방꾸미기 배치 목록을
 *       층마다 따로 저장한다 — 1층은 예전 그대로 PS.interiors['home'], 2층 'home@2', 3층 'home@3',
 *       지하 'home@-1'. 층을 오가면 그 층의 가구·충돌·탁자 위 물품·기본 가구 위치가 따로 쓰인다.
 *   (2) 호환: 예전에 저장한 배치는 그대로 1층 배치로 남고, 2·3층·지하는 기본 벽지·바닥만 있는
 *       빈 방으로 시작한다. 마스터/재민이 저장 분리·클라우드 동기화·내보내기(PKST1)도 그대로다.
 *   (3) 함께: 게임 퀴즈 문제창(.qz-q)에 white-space: pre-line — 영어 A/B 두 줄 대화가 두 줄로 보인다.
 *
 * ── 80차 (공부 아지트·스케줄러 · v-20261217-2200) — 흥미 요소·사용법 추가 ──────
 *   study.html: 정답 콤보(5연속 별빛·응원), 공부 파트너(알→새싹→성장→완성),
 *     하루 목표 출석 불꽃·연속 일수, 칭찬 스티커·칭호, 「❓ 사용법」 안내.
 *   planner.html: 완료 도장, 주간 달성 게이지·보상 쿠폰함, 집중 타이머(20/25분)·5분 휴식,
 *     「❓ 사용법」 안내. 기존 기능·저장 구조는 그대로.
 */
/*
 * ── 80차 (게임 화면 v80 · v-20261217-2350) — 포코피아·바이올렛 집 버그 6종 + 동숲식 방·계단 ──
 *   (1) 확장 방(좌·우·뒤)에 놓은 가구가 새로고침하면 거실 가운데로 몰리던 문제 —
 *       배치를 다듬는 decoHealSizes 가 모든 물품을 본채 사각형(11×9) 안으로 잘라 넣고 있었다.
 *       이제 물품마다 방을 먼저 가려 그 방 안에서만 겹침을 비킨다(확장 방 좌표 그대로 저장·복원).
 *   (2) 확장 방에서 꾸미기를 마치고 나서 집을 못 나가던 문제 — 통로(문) 자리와 현관 앞을
 *       모눈 배치에서 막고, 못 놓는 자리로 옮겨 둔 물건은 놓기/종료 때 원래 자리로 되돌린다.
 *   (3) 에어프라이어 같은 직접 놓은 물건을 고르지 못하던 문제 — 몸 앞의 놓은 물건이 사람보다 가까우면
 *       '🪑 옮기기·돌리기'가 먼저 뜨고(그 안에 🍳 요리하기·🧺 가방으로 치우기), 꾸미기 판에 '🪑 물건 고르기'
 *       목록과 모든 물건의 '🧺 가방으로 치우기'를 넣었다. 칸이 살짝 어긋나도 0.85m 안이면 집는다.
 *   (4) 게임을 켜자마자 집에 들어가면 실내가 안 보이던 문제 — 하늘의 해(skySun)·달이 applySky 가 돌기 전까지
 *       원점(0,0,0)에 반지름 9m 공으로 떠 있어 방을 통째로 덮었다. 실내에 들어가면 하늘 조각을 숨긴다.
 *   (5) 동숲식 방 가시성 — 방마다 메시 그룹(본채·좌·우·뒤)을 두고 지금 들어와 있는 방 + 그 방으로 통하는 문만
 *       보이게 했다. 들어가지 않은 방은 통째로 숨기고 그 문에는 닫힌 문짝을 세워 문 너머가 보이지 않는다.
 *       확장 방의 낮은 앞벽(0.9m)은 벽으로 꽉 막고(벽지 포함) 현관 문에도 닫힌 문짝을 달았다.
 *   (6) 층간 계단을 동물의 숲처럼 현관 바깥 좌·우 계단실로 — 왼쪽=위층, 오른쪽=아래층.
 *       앞벽을 계단 통로(1.56m)만큼 비우고 바깥에 낮은 계단실(1.35m 벽)을 붙였다. 방 안 공간을 쓰지 않고,
 *       계단실 앞에서 행동 버튼으로 층을 오간다(포코피아 집·바이올렛 건물 공통).
 *
 * ── 81차 (게임 화면 v81 · v-20261217-2510) — 재미·학습 9종 + 실내 문짝 열림·닫힘 모션 ──
 *   사용자 확정 9가지: ①채집·낚시·발굴 대성공 퀴즈 ②주민 포켓몬 퀴즈 부탁 & 단짝 보너스
 *   ③전설 포켓몬 석판 해독 미션 ④테라스탈 퀴즈 버스트 ⑤잠긴 보물상자 & 트레이너 퀴즈 배틀
 *   ⑥진화·기술 각성 퀴즈 ⑦테라 레이드 보호막 깨기 ⑧3×3 학습 빙고 & 오답 복수전
 *   ⑨과목 칭호 & 황금 트로피 가구 — 포코피아·바이올렛 두 게임에 모두 들어갔고,
 *   저장은 새 칸 fun81.v1(마스터/재민이 이름공간 자동 분리, 옛 저장은 기본값으로 시작).
 *   + 집 안 통로 문(거실↔좌·우·뒤 방)과 현관문이 경첩을 축으로 스르르 열렸다 닫히는 모션.
 *   + 로사 공략 9번째 파트·바이올렛 공략 8번째 파트·설정/빙고 패널에 사용법 반영.
 */
/* 2026-12-19 3단계-B (v-20261219-2355) — sw.js 프리캐시 최적화
 *   · 박물관 그림 310장(약 8.5MB)을 버전별 코어 캐시와 분리한 MUSEUM_CACHE('jms-museum-v1')에 '없는 것만' 담는다.
 *     → 버전을 올릴 때마다 cache:'reload' 로 8.5MB를 다시 받지 않는다.
 *   · 정적 파일(그림 등) 캐시 조회에 ignoreSearch: true — ?v=1 쿼리가 붙은 그림도 프리캐시 hit.
 *   · HTML·JS·JSON·울음 파일의 Network-First(최신 먼저) 동작은 그대로.
 *   · 3단계-B 본문 변경: game.html(포코피아·바이올렛 8장 스토리·8배지·5군단·공통 시간/빙고), mario.html(1시간 제한·4게임 합계 2시간·공유 빙고).
 */
/* 2026-12-20 (4단계 안전 개선 · v-20261220-0300) — sw.js
 *   · 「재민이의 게임 랜드」 통합: game.html 이 허브가 되고 마리오는 assets/mario-game.js(iframe srcdoc)로 실행.
 *     공개 mario.html 은 삭제 — PRECACHE 에서 ./mario.html 을 빼고 ./assets/mario-game.js 를 넣음.
 *   · 오프라인 504 개선: 오프라인용 문제 전체 저장 캐시(jms-offline-q)를 Network-First 실패 시 함께 찾음.
 *   · 문제은행 학년 간 중복 정리(53,632→49,759문항) 반영 · game.html 의 죽은 친구 초대(PeerJS) 코드 제거.
 */
/* 2026-12-19 (2단계 안전 개선 · v-20261219-2310) — sw.js
 *   · PRECACHE에 ./mario.html(마리오·루이지 2D 학습 RPG)과 mario.html이 쓰는 종이 캐릭터 조각 14장 추가 — 이제 마리오도 오프라인 첫 실행이 된다.
 *   · mario.html에 서비스워커 등록 코드·「🔄 최신 버전 새로 받기」 추가, index.html 런처 카드·매니페스트 바로가기 연결.
 *   · planner.html: 오늘 미션 자동 체크는 4단계(단원 학습 완료, kind:'unit4') 기록만 인정(독서&논술 essay·영어전화 phone 제외).
 *   · game.html: 평문 마스터 코드 제거(내장 SHA-256 해시 비교) · 뿌요&테트리스 퍼즐 화면의 친구 초대 버튼·문구 정리.
 *   · study.html: 풀이해설 마스터코드도 SHA-256 해시 비교로 전환. payroll/accounting/law: work.webmanifest·업무용 아이콘.
 *   · law.html: A4 인쇄 스타일·모바일 반응형 보강. payroll.html: 새 기기 기본 적용 연도를 기본 기준팩(2027년)과 맞춤.
 *   · 문제은행: 같은 조합 안 정확 중복 5문항 정리(53,637→53,632) · README 갱신. LATEST_UPDATE.md는 공개 저장소에서 제거.
 */
/* 2026-12-20 (7A단계 · v-20261220-0800) — game.html 포코피아 폭포·물 규칙
 *   · 동숲식 폭포: 턱에서 둥글게 말려 내려오는 곡면 립 + 서로 다른 속도·스케일의 반투명 물줄기 2~3겹 + 수직 하이라이트(반짝임)
 *     + 가장자리 흰 물거품 라인 + 밑동 몽글 거품 덩어리·동심원 파문·수증기 미스트
 *     + 꺾임·단차 코너·절벽 접합부를 둥근 이끼 바위·양치/풀숲·작은 꽃/수초로 마감 (장식은 충돌 없음).
 *   · 물·강·바다·서브섬 이동 규칙: 윗 호수·폭포·강은 입수 불가(낚시만 · 폭포오르기로만 오르내리기) /
 *     메인섬 바다 둘레는 수영·잠수 기술 전에도 자유 헤엄·잠수 / 서브섬은 헤엄쳐 진입 불가 — 선착장 라프라스 배로만.
 *   · 로사 공략·게임 공략·기술 안내 문구 일치. 화면 v87.
 */
/* 2026-12-20 (7B단계 · v-20261220-0900) — 공부 아지트·스케줄러 대개편 + STUDY_SYNC
 *   study.html: 학년 변경 마스터 코드 잠금(비노출·SHA-256) · 어제 게임 오답 복습 카드(fun81.v1) ·
 *     7일 망각곡선 오답노트·나만의 오답 시험지(A4 인쇄) · 오답 「왜 헷갈렸지?」 메모+보너스 도장 ·
 *     pokestudy.seen_today.v1 연결(당일 중복 출제 방지) · 독서&논술/영어 전화 보너스 도장(4단계 unit4 게이트 그대로).
 *   planner.html: 「부모 PIN」→「마스터 코드」 통일 · 주간 공부·게임 균형 리포트(엄마용 요약 인쇄) ·
 *     시험 D-day 자동 분배 · 미션 원터치 25분 집중 타이머+아지트 링크 · 시험 전날 10분 요약 카드 ·
 *     엄마용 주간 약점·칭찬판(마스터 코드 잠금, 잠긴 동안 내용 DOM 비노출).
 *   assets/study-sync.js: study+planner 공용 STUDY_SYNC(연결 전 조용히 로컬 저장만, 콘솔 오류 0) — 엔드포인트 슬롯 '' + localStorage 오버라이드.
 */
/* 2026-12-20 (7C단계 · v-20261220-1000 · 화면 v88) — 폭포 마감 3종 + 포코·바이올렛 완성도 7종 + 마리오 UI
 *   game.html 폭포: ① 이끼 바위·양치·풀숲을 지형 최저점에 r*0.42 깊게 파묻어 공중에 뜨는 장식 0개
 *     ② 윗물줄기 끝과 곡면 립 상단을 겹침 리본+작은 흰 거품 줄로 이어 흙 경계선 제거
 *     ③ 가늘고 뾰족한 막대형 갈대를 둥근 잎 클러스터·부드러운 덤불·수련꽃으로 교체
 *   포코피아·바이올렛 저부하 체감 완성도: 시간대별 하늘빛 안개(아침 복숭아·낮·노을·밤 남보라+창문 불빛) /
 *     반투명 접지 그림자(블롭) + 발밑 먼지(육지)·물방울(바다) / 0.05초 히트스톱+미세 화면 흔들림+빛 입자 /
 *     잔디·흙길 CanvasTexture 결 + 바람에 살랑이는 풀·꽃 / 우리 집 창문 햇살 기둥+따뜻한 간접광(전등 ON/OFF 조화) /
 *     바이올렛 기술 속성별 파티클 궤적+큰 기술·테라스탈 카메라 줌인 / 포켓몬 숨쉬기·통통 대기 모션.
 *   assets/mario-game.js: 세로 화면에서 🌟 리플레이 버튼과 "📱 가로로 돌리면 더 넓게 보여요" 토스트가 겹치지 않게
 *     토스트 top 을 버튼 아래(48px+safe-area)로 내림.
 */
/*
 * ── 8단계 (2026-12-20, sw v-20261220-1200) — 공부 아지트 알맹이 콘텐츠 10종 대보강 + 사전 발음(🔊) ──
 *   · assets/study-content-pack.js (새 파일, PRECACHE 에 추가) — 사설 새 주제 5편 + 문단별 글쓰기 힌트,
 *     e북 새 작품 9종(저작권 만료 고전 7 + 창작 단편 2) + 낱말 주석·독후 질문 3개(기존 48종에도 세 번째 질문),
 *     사전 162개 표제어 발음·쉬운 비유·한자 활용 낱말·예문 2 + 새 표제어 40개,
 *     영어 전화 새 상황극 8종 + 모든 상황극 핵심 표현 3줄 요약, 역사 연표·인물 카드 9장, 과학 생활 Q&A 12장,
 *     수학 실생활 SVG 치트키 8장, 맞춤법·속담·사자성어·미니 퀴즈, 헷갈리는 영어 발음 4쌍·회화 패턴 24개.
 *   · study.html: 9번째 탭 「🎒 배움 카드」, 사전 발음 표기 + 🔊 발음 듣기(Web Speech API, 미지원 시 안내 토스트),
 *     논술 작성 칸의 💡 첫 문장 힌트·추천 어휘(누르면 본문에 삽입), e북 낱말 주석 밑줄·주석 목록·독후 질문 카드.
 *   · 문제은행: 해설이 짧은 4,888문항에 보조 팁·핵심 원리 한 줄을 보강하고 전수 재해시(무결성 일치).
 *   · 전체 사이트 최종 전수 재검사(콘솔 오류 0·프리캐시 200·옛 흔적 0·공략 최신 일치).
 */
/* 2026-12-20 (진동 확정 패턴 · v-20261220-1550) — 4개 게임 진동을 케이스 착용 기준 확정 패턴으로 교체
 *   · game.html VIB_PAT: 포코피아·바이올렛·뿌요&테트리스 모든 이벤트 교체(뿌요 신기록 chain 패턴 추가, 직접 호출 fallback 320ms)
 *   · assets/mario-game.js MVIB_PAT: 코인·밟기/블록 깨기·정답/깃발 룰렛·피격/오답 교체
 *   · 임시 haptic-test.html 삭제(공개·비공개 양쪽) · 진동 ON/OFF 저장 키·토글 그대로
 */
/* 2026-12-20 (학습 동기화 연결 · v-20261220-1600) — 공부 아지트·스케줄러 드라이브 동기화 가동
 *   · assets/study-sync.js: ENDPOINT_URL 에 mnr10042@gmail.com 학습 전용 Apps Script 웹앱(jaemin-study-sync-v1) /exec 주소 연결.
 *     저장 파일 jaemin-study-sync-v1.json (mnr10042 드라이브 루트 · mnr10041@gmail.com 뷰어 공유, 게임 동기화와 완전 분리).
 *   · study.html·planner.html: 채점·저장·앱 실행 시 STUDY_SYNC.requestPush 로 당일 시험지 스냅샷·주간 약점/칭찬·스케줄러 상태를 자동 전송.
 */
/* 2026-12-20 (공부 아지트 TTS 안전 발화 · v-20261220-1635) — 사전·배움 카드·칠판 강의 음성을 안드로이드 크롬·삼성인터넷·인앱 브라우저에서도
 *   · study.html: safeSpeak 코어 — speaking||pending 일 때만 cancel 뒤 80ms 지연 speak · 전후 resume · localService 음성 우선 · voice 없는 1회 재시도
 *   · 1.2초 무음이면 안내 토스트, 네이버 앱 등 인앱 브라우저는 「크롬으로 열기(intent://) · 주소 복사」 배너
 *   · speakAny·speakEn·chalkSpeak 모두 safeSpeak 경유 (PRECACHE 목록 변경 없음)
 */
/* 2026-12-20 (공부 아지트 AI 선생님 4명 교체 · 자료보드 점선 정리 · v-20261220-1645)
 *   · study.html: 칠판 강의실 AI 쌤을 과목별 일러스트 4명으로 교체 — 국어·통합 f1 / 수학·과학 m1 / 영어 f2 / 사회·역사 m2,
 *     이름표도 「국어 쌤」처럼 과목에 맞게 표시, 말할 때 이미지가 살짝 흔들리는 애니메이션(.talking .ai-figure).
 *   · study.html: 칠판 자료보드(.bb-fig-card)와 수식 상자(.blackboard .lec-formula)의 점선 테두리를 은은한 실선 +
 *     넉넉한 안쪽 여백으로 바꿔 글자·그림이 선에 겹치지 않게 정리.
 *   · PRECACHE: assets/ai-teacher-{f1,m1,f2,m2}.png 4장 추가.
 */
/* 2026-12-20 (공부 아지트 AI 선생님 4명 이름 · 개념 지도 점선 교정 · v-20261220-1657)
 *   · study.html: AI 선생님 이름표를 확정 이름으로 — 국어·통합 「서윤 쌤」 / 수학·과학 「도현 쌤」 /
 *     영어 「하린 쌤」 / 사회·역사 「준우 쌤」. 이름표·alt·aria-label·칠판 상단·강의실 안내 문구에 반영.
 *   · study.html: mindmapSvg()의 점선이 가운데 원·제목 글씨 위를 가로지르던 문제 교정 —
 *     연결선(연한 실선)을 맨 뒤(1층)로, 도형·박스를 중간(2층), 글자를 맨 위(3층)로 그리도록 레이어 순서 교정.
 *     긴 단원 제목은 알약(둥근) 박스로 넓혀 잘리지 않게 하고, h=186으로 간격 확보.
 *   · PRECACHE 목록 변경 없음.
 */
const VERSION = 'v-20261220-1657';
/*
 * ── 84차 (게임 화면 v84 · v-20261219-0130) — 천장등 정리 · 섬 전체 구역 · 캠핑장 동적 · 건물 옮기기 · 도면 건설 · 석판 축복/재도전 · 5×5 빙고 · HUD 친구 ──
 *   ① 꾸밀 수 없는 주요 건물(박물관·나모상점·의상실·스튜디오·벽지/요리/제작 상점·안내소)의 3D 천장등(ceilight)을
 *      props·addFurniture·addFurnitureShape 3중으로 제거 — 천장등 오브젝트·불 켜기/끄기 상호작용이 사라졌다.
 *      우리 집(방별 보이지 않는 천장 전등·HUD 💡/🌙)과 주민 집은 그대로.
 *   ② 친구 「일할 구역」에 「🌐 섬 전체」 추가 — 친구는 특기별 대상(채집=숲·풀밭, 채굴=광산, 낚시=물가, 물주기=밭 전체,
 *      분류=반경 제한 없음, 어지르기=섬 전체 배회)을 섬 전체에서 찾아 일한다. 분류 판의 「섬 전체」 버튼은 하나로 통일.
 *   ③ v83 잔여 버그: ④ 보관처 버튼 중복 방지(dedupe) · 바깥섬 수확 알림 토스트의 <b> 태그 노출 제거.
 *   ④ 캠핑장은 방문자(손님)가 있을 때만 텐트·모닥불·충돌이 서고, 없으면 흙바닥·돌 모닥불 흔적만 남는 빈 캠핑터
 *      (걸어 들어갈 수 있다). 미니맵·상호작용 문구·캠핑장 NPC도 손님 유무에 따라 바뀐다.
 *   ⑤ Lv.30 「🏗️ 건물 옮기기」 — 메인섬 건물을 하나씩 고르고 학습문제 1개를 맞힌 뒤 초록/빨간 바닥 도면 배치로
 *      새 자리를 정해 확정. 내가 지은 건물·작업장·기숙사는 철거도 가능(문제 1개). 옮긴 자리는 저장된다.
 *   ⑥ 작업장·기숙사 짓기 = 재료(나무·돌)+코인 소량+학습문제 1개+도면 배치 모드. 부족하면 필요한 것과 얻는 법 안내.
 *   ⑦ 고대 석판 지속 효과: 매일 1회 「석판 축복」(문제 1개) → 2시간 동안 채집 재료·코인·경험치 1.5배, 희귀 확률↑
 *      주간 석판 재도전(석판별 주 1회) → 5/5 완성 시 코인·경험치와 함께 전설 포켓몬 재강림(재조우).
 *   ⑧ 학습 빙고 3×3 → 5×5(25칸·가로5+세로5+대각2=12줄), 3·6·9·12줄 단계 보상·판 완성 보상, 옛 v1 저장 이전.
 *   ⑨ 포코피아 HUD에 「👥 친구」 버튼 추가 — 안내소 안에만 있던 친구 창을 바로 연다.
 *   ⑩ 로사 공략·안내 문구 전반 갱신.
 */
/*
 * ── 83차 (게임 화면 v83 · v-20261218-0110) — 친구 채용 세분화 · 작업장 · 기숙사 · 방 천장 불 · 바깥섬 채집 ──
 *   ① 친구마다 '일(특기) · 일할 구역 · 무엇을 모을지 · 어디에 모을지 · 어느 작업장'을 따로 정한다
 *      (분류하기는 종류·구역·보관처까지). 종류별 채용 한도(분류 3·어지르기 1·채집 4·물주기 2·낚시 2·
 *      채굴 2·제작·가공 2·요리 1·돌봄 2)를 넘으면 같은 일 친구를 쉬게 하고 교체한다.
 *   ② 주인공이 특기별 작업장(공장·사무실)과 기숙사(숙소)를 지어 준다. 친구들은 섬을 떠나지 않고
 *      낮에는 작업장·구역에서 일하고 밤(19:30~06:30)·쉬는 날에는 기숙사로 돌아가 잔다.
 *   ③ 집 안 방(거실·좌/우/뒤 방·2·3층·지하)마다 보이지 않는 천장 기본 전등을 두고, 실내 HUD의
 *      💡/🌙 버튼으로 지금 서 있는 방의 불을 끄고 켠다(방마다 저장). 꾸밀 수 있는 건물(우리 집·주민 집)만.
 *   ④ 바깥섬 자연물 채집 연결: 나무·야자수·작물·꽃·버섯·산호·갈대·풀·광맥·바위·섬 소품에서
 *      그 섬 생태에 맞는 재료·과일·작물을 캔다(농장섬·꽃섬은 희귀 작물·희귀 꽃). 물가에서도 캘 것이
 *      바로 앞에 있으면 '바다에 들어가기'보다 채집이 먼저 나온다. 캔 자리는 10분 뒤 되살아난다.
 *   ⑤ 로사 공략 ③·⑥·⑩ 파트, 채용 창·분류 판 안내문, 로사 대화까지 최신 기능으로 갱신.
 */
/*
 * 마리오 맵·파이프·블록 보완(2026-12-16, mario.html) — 화면 변화는 마리오 필드만.
 *   (1) 구역 지형 다양화: 구역마다 6개 지구를 9가지 모양(계단·타워·점프 발판·공중 다리·아치·섬·언덕·
 *       승강 이동 발판·왕복 이동 발판)에서 다른 순서로 조합(12구역 12가지). 이동 발판은 위에 서면 태워 간다.
 *   (2) 파이프: 모든 구역 정확히 3개(초반·중반·후반) — 보너스(문제)·이동(앞으로 워프)·코인 파이프.
 *   (3) ? 블록: 놓을 때마다 겹침·머리 위 여유·아래 접근 통로·점프 높이를 검사해 못 쓰는 블록 0건.
 *       검수용 MARIO.mapAudit() 추가 — 12구역 전수 결과 문제 0건.
 *   (4) 미니게임 낙하 속도 완화: 코인 러시 코인 1.8~2.6초 → 3.0~4.1초(생성 간격 2배), 폭탄 피하기 동일 비율.
 */
/*
 * 문제은행 보완(2026-12-16, 화면 변화 없음) — 학습앱·게임·마리오가 함께 쓰는 문제은행
 *   (1) 영어: 지문 없이 풀 수 없던 문항을 바로잡았다 — ‘밑줄 친 낱말 …’(문장이 없던 222문항),
 *       발문 없이 빈칸만 있던 어법 문항 268문항, 주어가 복수인데 ‘a student’가 붙은 비문 24문항,
 *       ‘has gone the work’·‘was gone by Mina’처럼 어법에 맞지 않던 18문항을 고쳤다.
 *   (2) EBS 문항 168개의 정답 번호를 바로잡았다(제작 자료가 1부터 시작해 한 칸씩 밀려 있었고,
 *       22문항은 보기 밖 번호를 가리켜 아예 채점이 안 됐다).
 *   (3) 둘레 문항 62개 추가 — 정오각형·정육각형·정팔각형·마름모·평행사변형·사다리꼴·ㄱ자·ㄷ자·계단형·
 *       원·반원·사분원. bankFigSvg(학습앱)·QUIZ.figSvg(게임)에 ‘여러 변 다각형(poly)’ 그림을 넣어
 *       변 길이를 정확한 비율로 그린다(답은 그림에 찍지 않는다).
 *   (4) 국어 품사 문항 205개 추가 — 문장 속 품사 판별·품사 통용·품사 개수·꾸며 주는 말·개념 문항.
 *   (5) mario.html 문제 팝업이 영어 지문(q.p)을 보여 주지 않고 5지선다의 ⑤번을 잘라 내던 문제를 고쳤다.
 */

/*
 * 77차 — 게임 화면 v77: 포코피아 집 확장 보완.
 *   (1) 확장 방(좌·우·뒤) 하나의 크기 = 확장 전 집의 내부 크기(11×9m)와 똑같이 키웠다
 *       (예전 74차는 5.0×4.4라 절반 크기였다). 문(2.2m) 통로·충돌·이동 범위·모눈도 새 크기에 맞췄다.
 *   (2) 확장 방과 2·3층·지하에는 자동으로 들어가던 기본 가구를 모두 빼고 '기본 벽지·바닥만 깔린 빈 방'으로 열린다.
 *       (1층 본채의 가구와 직접 놓은 물품은 그대로)
 *   (3) 집 밖 외관은 옆에 별채를 붙이던 방식을 없애고, 원래 집 모양·비율 그대로 전체만 조금 키운다
 *       (방 하나마다 +4%, 층마다 +3%, 최대 1.18배). 현관 앞 위치·진입 판정·우편함 자리도 키운 만큼 맞췄다.
 *   (4) 방꾸미기 모눈은 '지금 서 있는 방' 기준으로 깔리고(22×18칸), 방마다 따로 꾸밀 수 있다.
 *   (5) 방이 여러 개가 되면서 카메라가 벽 뒤로 넘어가면 그 벽만 잠깐 감춰 방 안이 가리지 않게 했다.
 */
/*
 * 75차 — 게임 화면 v76: 포코피아 서브섬 20곳 자연 배경·생태계 전면 개편.
 *   섬마다 다른 해안선·모래 비탈·구릉·오솔길·웅덩이와 바다로 흐르는 개울·바닥 결·색조,
 *   섬 이름에 맞춘 꽃·나무(침엽/활엽)·작물·바위·버섯·산호·광석·소품과 대표 포켓몬 서식.
 *   지형 청크 대기열 정리 버그(T_QUEUE 재할당 → 매 프레임 예외)와 청크 인스턴스 버퍼 해제, 흙밭 색도 함께 고쳤다.
 */
const CACHE_NAME = 'jms-space-' + VERSION;
/* 2026-12-19 3단계-B — 박물관 그림 310장(약 8.5MB)은 버전과 따로 두는 캐시에 담습니다.
   · 버전을 올릴 때마다 cache:'reload' 로 8.5MB를 다시 받던 것을 없앴습니다(없는 그림만 받아요).
   · 코어 프리캐시(PRECACHE)에는 큰 부가 이미지가 없다 — 설치가 가볍고 빠릅니다. */
const MUSEUM_CACHE = 'jms-museum-v1';
/* 4단계 — 「📶 오프라인용 문제 전체 저장」 캐시(study.html·game.html 의 OFFLINE_Q 가 채운다). 버전과 따로 둔다. */
const OFFLINE_Q_CACHE = 'jms-offline-q';

const PRECACHE = [
  './',
  './index.html',
  './work.html',
  './study.html',
  './planner.html',
  './game.html',
  './assets/mario-game.js',
  './assets/study-sync.js',
  './assets/study-content-pack.js',
  './assets/ai-teacher-f1.png',
  './assets/ai-teacher-m1.png',
  './assets/ai-teacher-f2.png',
  './assets/ai-teacher-m2.png',
  './payroll.html',
  './accounting.html',
  './law.html',
  './manifest.webmanifest',
  './work.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/work-192.png',
  './icons/work-512.png',
  './icons/work-apple-touch-icon.png',
  './assets/chars/liko_f.webp',
  './assets/chars/roy_f.webp',
  './assets/chars/dot_f.webp',
  './assets/chars/ringo_f.webp',
  './assets/chars/arle_f.webp',
  './assets/chars/amitie_f.webp',
  './assets/chars/tee_f.webp',
  './assets/chars/ess_f.webp',
  './assets/chars/mar_f.webp',
  './assets/chars/squares_f.webp',
  './assets/chars/ringo.webp',
  './assets/chars/arle.webp',
  './assets/chars/amitie.webp',
  './assets/chars/tee.webp',
  './assets/chars/ess.webp',
  './assets/chars/mar.webp',
  './assets/chars/squares.webp',
  './assets/chars/pokopia_boy.webp',
  './assets/chars/pokopia_girl.webp',
  './assets/chars/pokopia_ditto.webp',
  './assets/chars/pokopia_boy_f.webp',
  './assets/chars/pokopia_girl_f.webp',
  './assets/chars/pokopia_ditto_f.webp',
  './assets/chars/pokopia_boy_old.webp',
  './assets/chars/pokopia_girl_old.webp',
  './assets/chars/pokopia_boy_f_old.webp',
  './assets/chars/pokopia_girl_f_old.webp',
  './assets/chars/liko_full.webp',
  './assets/chars/roy_full.webp',
  './assets/chars/dot_full.webp',
  './assets/chars3d/liko.glb',
  './assets/chars3d/roy.glb',
  './assets/chars3d/dot.glb',
  './assets/questions/index.json',
  './assets/questions/e1_kor/index.json',
  './assets/questions/e1_math/index.json',
  './assets/questions/e1_eng/index.json',
  './assets/questions/e1_soc/index.json',
  './assets/questions/e1_sci/index.json',
  './assets/questions/e2_kor/index.json',
  './assets/questions/e2_math/index.json',
  './assets/questions/e2_eng/index.json',
  './assets/questions/e2_soc/index.json',
  './assets/questions/e2_sci/index.json',
  './assets/questions/e3_kor/index.json',
  './assets/questions/e3_math/index.json',
  './assets/questions/e3_eng/index.json',
  './assets/questions/e3_soc/index.json',
  './assets/questions/e3_sci/index.json',
  './assets/questions/e4_kor/index.json',
  './assets/questions/e4_math/index.json',
  './assets/questions/e4_eng/index.json',
  './assets/questions/e4_soc/index.json',
  './assets/questions/e4_sci/index.json',
  './assets/questions/e5_kor/index.json',
  './assets/questions/e5_math/index.json',
  './assets/questions/e5_eng/index.json',
  './assets/questions/e5_soc/index.json',
  './assets/questions/e5_sci/index.json',
  './assets/questions/e6_kor/index.json',
  './assets/questions/e6_math/index.json',
  './assets/questions/e6_eng/index.json',
  './assets/questions/e6_soc/index.json',
  './assets/questions/e6_sci/index.json',
  './assets/questions/m1_kor/index.json',
  './assets/questions/m1_math/index.json',
  './assets/questions/m1_eng/index.json',
  './assets/questions/m1_soc/index.json',
  './assets/questions/m1_sci/index.json',
  './assets/questions/m2_kor/index.json',
  './assets/questions/m2_math/index.json',
  './assets/questions/m2_eng/index.json',
  './assets/questions/m2_soc/index.json',
  './assets/questions/m2_sci/index.json',
  './assets/questions/m3_kor/index.json',
  './assets/questions/m3_math/index.json',
  './assets/questions/m3_eng/index.json',
  './assets/questions/m3_soc/index.json',
  './assets/questions/m3_sci/index.json',
  './assets/questions/h1_kor/index.json',
  './assets/questions/h1_math/index.json',
  './assets/questions/h1_eng/index.json',
  './assets/questions/h1_soc/index.json',
  './assets/questions/h1_sci/index.json',
  './assets/questions/h2_kor/index.json',
  './assets/questions/h2_math/index.json',
  './assets/questions/h2_eng/index.json',
  './assets/questions/h2_soc/index.json',
  './assets/questions/h2_sci/index.json',
  './assets/questions/h3_kor/index.json',
  './assets/questions/h3_math/index.json',
  './assets/questions/h3_eng/index.json',
  './assets/questions/h3_soc/index.json',
  './assets/questions/h3_sci/index.json',
  './assets/cries/index.json',
  /* 페이퍼 마리오 스프라이트(마리오·루이지) — 오프라인에서도 종이 캐릭터가 나오도록 */
  './assets/mario/pm_mario_idle0.webp',
  './assets/mario/pm_mario_idle1.webp',
  './assets/mario/pm_mario_idle2.webp',
  './assets/mario/pm_mario_idle3.webp',
  './assets/mario/pm_mario_idle4.webp',
  './assets/mario/pm_mario_idle5.webp',
  './assets/mario/pm_mario_idle6.webp',
  './assets/mario/pm_mario_idle7.webp',
  './assets/mario/pm_mario_walk0.webp',
  './assets/mario/pm_mario_walk1.webp',
  './assets/mario/pm_mario_walk2.webp',
  './assets/mario/pm_mario_walk3.webp',
  './assets/mario/pm_mario_walk4.webp',
  './assets/mario/pm_mario_walk5.webp',
  './assets/mario/pm_mario_walk6.webp',
  './assets/mario/pm_mario_walk7.webp',
  './assets/mario/pm_mario_walk8.webp',
  './assets/mario/pm_mario_walk9.webp',
  './assets/mario/pm_luigi_idle0.webp',
  './assets/mario/pm_luigi_idle1.webp',
  './assets/mario/pm_luigi_walk0.webp',
  './assets/mario/pm_luigi_walk1.webp',
  './assets/mario/pm_luigi_walk2.webp',
  './assets/mario/pm_luigi_walk3.webp',
  './assets/mario/pm_luigi_walk4.webp',
  './assets/mario/pm_luigi_walk5.webp',
  './assets/mario/pm_luigi_walk6.webp',
  './assets/mario/pm_luigi_walk7.webp',
  './assets/mario/pm_luigi_walk8.webp',
  './assets/mario/pm_luigi_walk9.webp',
  /* 페이퍼 마리오 캐릭터 통일(2026-12-15 15:30) — 피치·키노피오·적·보스까지 종이 그림 */
  './assets/mario/pm2_peach.webp',
  './assets/mario/pm2_toad.webp',
  './assets/mario/pm2_bluetoad.webp',
  './assets/mario/pm2_luma.webp',
  './assets/mario/pm2_goomba.webp',
  './assets/mario/pm2_koopa.webp',
  './assets/mario/pm2_boo.webp',
  './assets/mario/pm2_piranha.webp',
  './assets/mario/pm2_spiny.webp',
  './assets/mario/pm2_hammerbro.webp',
  './assets/mario/pm2_beetle.webp',
  './assets/mario/pm2_goombaKing.webp',
  './assets/mario/pm2_kingBoo.webp',
  './assets/mario/pm2_catherine.webp',
  './assets/mario/pm2_bowserJr.webp',
  './assets/mario/pm2_dryBowser.webp',
  './assets/mario/pm2_bowser.webp',
  /* 마리오·루이지 종이 캐릭터 본체·몸 조각(2026-12-19 2단계 — mario.html이 실제로 쓰는데 빠져 있던 14개) */
  './assets/mario/mario.webp',
  './assets/mario/mario_idle.webp',
  './assets/mario/luigi.webp',
  './assets/mario/luigi_idle.webp',
  './assets/mario/mario_torso.webp',
  './assets/mario/mario_armB.webp',
  './assets/mario/mario_armF.webp',
  './assets/mario/mario_legB.webp',
  './assets/mario/mario_legF.webp',
  './assets/mario/luigi_torso.webp',
  './assets/mario/luigi_armB.webp',
  './assets/mario/luigi_armF.webp',
  './assets/mario/luigi_legB.webp',
  './assets/mario/luigi_legF.webp',
  './assets/chars/rico_bust.webp',
  './assets/chars/roy_bust.webp',
  './assets/chars/dot_bust.webp'
];

/* 72차 — 박물관 전시물 2D 도감 일러스트 284장(약 8MB).
   앱 화면이 먼저 준비되도록 위 목록을 받은 뒤 이어서 담는다. */
const PRECACHE_MUSEUM = [
  './assets/museum/fis001.webp',
  './assets/museum/fis002.webp',
  './assets/museum/fis003.webp',
  './assets/museum/fis004.webp',
  './assets/museum/fis005.webp',
  './assets/museum/fis006.webp',
  './assets/museum/fis007.webp',
  './assets/museum/fis008.webp',
  './assets/museum/fis009.webp',
  './assets/museum/fis010.webp',
  './assets/museum/fis011.webp',
  './assets/museum/fis012.webp',
  './assets/museum/fis013.webp',
  './assets/museum/fis014.webp',
  './assets/museum/fis015.webp',
  './assets/museum/fis016.webp',
  './assets/museum/fis017.webp',
  './assets/museum/fis018.webp',
  './assets/museum/fis019.webp',
  './assets/museum/fis020.webp',
  './assets/museum/fis021.webp',
  './assets/museum/fis022.webp',
  './assets/museum/fis023.webp',
  './assets/museum/stg001.webp',
  './assets/museum/stg002.webp',
  './assets/museum/stg003.webp',
  './assets/museum/fos01.webp',
  './assets/museum/fos02.webp',
  './assets/museum/fos03.webp',
  './assets/museum/fos04.webp',
  './assets/museum/fos05.webp',
  './assets/museum/fos06.webp',
  './assets/museum/fos07.webp',
  './assets/museum/fos08.webp',
  './assets/museum/fos09.webp',
  './assets/museum/fos10.webp',
  './assets/museum/fos11.webp',
  './assets/museum/fos12.webp',
  './assets/museum/fos13.webp',
  './assets/museum/fos14.webp',
  './assets/museum/fos15.webp',
  './assets/museum/fos16.webp',
  './assets/museum/fos17.webp',
  './assets/museum/fos18.webp',
  './assets/museum/fos19.webp',
  './assets/museum/fos20.webp',
  './assets/museum/fos21.webp',
  './assets/museum/fos22.webp',
  './assets/museum/fos23.webp',
  './assets/museum/fos24.webp',
  './assets/museum/ins001.webp',
  './assets/museum/ins002.webp',
  './assets/museum/ins003.webp',
  './assets/museum/ins004.webp',
  './assets/museum/ins005.webp',
  './assets/museum/ins006.webp',
  './assets/museum/ins007.webp',
  './assets/museum/ins008.webp',
  './assets/museum/ins009.webp',
  './assets/museum/ins010.webp',
  './assets/museum/ins011.webp',
  './assets/museum/ins012.webp',
  './assets/museum/ins013.webp',
  './assets/museum/ins014.webp',
  './assets/museum/ins015.webp',
  './assets/museum/ins016.webp',
  './assets/museum/ins017.webp',
  './assets/museum/ins018.webp',
  './assets/museum/ins019.webp',
  './assets/museum/ins020.webp',
  './assets/museum/ins021.webp',
  './assets/museum/ins022.webp',
  './assets/museum/ins023.webp',
  './assets/museum/ins024.webp',
  './assets/museum/ins025.webp',
  './assets/museum/ins026.webp',
  './assets/museum/ins027.webp',
  './assets/museum/ins028.webp',
  './assets/museum/ins029.webp',
  './assets/museum/ins030.webp',
  './assets/museum/ins031.webp',
  './assets/museum/ins032.webp',
  './assets/museum/ins033.webp',
  './assets/museum/ins034.webp',
  './assets/museum/ins035.webp',
  './assets/museum/ins036.webp',
  './assets/museum/ins037.webp',
  './assets/museum/ins038.webp',
  './assets/museum/ins039.webp',
  './assets/museum/ins040.webp',
  './assets/museum/ins041.webp',
  './assets/museum/ins042.webp',
  './assets/museum/ins043.webp',
  './assets/museum/ins044.webp',
  './assets/museum/ins045.webp',
  './assets/museum/ins046.webp',
  './assets/museum/ins047.webp',
  './assets/museum/ins048.webp',
  './assets/museum/ins049.webp',
  './assets/museum/ins050.webp',
  './assets/museum/ins051.webp',
  './assets/museum/ins052.webp',
  './assets/museum/ins053.webp',
  './assets/museum/ins054.webp',
  './assets/museum/ins055.webp',
  './assets/museum/ins056.webp',
  './assets/museum/ins057.webp',
  './assets/museum/ins058.webp',
  './assets/museum/ins059.webp',
  './assets/museum/ins060.webp',
  './assets/museum/ins061.webp',
  './assets/museum/ins062.webp',
  './assets/museum/ins063.webp',
  './assets/museum/ins064.webp',
  './assets/museum/ins065.webp',
  './assets/museum/ins066.webp',
  './assets/museum/ins067.webp',
  './assets/museum/ins068.webp',
  './assets/museum/ins069.webp',
  './assets/museum/ins070.webp',
  './assets/museum/ins071.webp',
  './assets/museum/ins072.webp',
  './assets/museum/ins073.webp',
  './assets/museum/ins074.webp',
  './assets/museum/ins075.webp',
  './assets/museum/ins076.webp',
  './assets/museum/ins077.webp',
  './assets/museum/ins078.webp',
  './assets/museum/ins079.webp',
  './assets/museum/ins080.webp',
  './assets/museum/ins081.webp',
  './assets/museum/ins082.webp',
  './assets/museum/ins083.webp',
  './assets/museum/ins084.webp',
  './assets/museum/ins085.webp',
  './assets/museum/ins086.webp',
  './assets/museum/ins087.webp',
  './assets/museum/ins088.webp',
  './assets/museum/ins089.webp',
  './assets/museum/ins090.webp',
  './assets/museum/ins091.webp',
  './assets/museum/pl001.webp',
  './assets/museum/pl002.webp',
  './assets/museum/pl003.webp',
  './assets/museum/pl004.webp',
  './assets/museum/pl005.webp',
  './assets/museum/pl006.webp',
  './assets/museum/pl007.webp',
  './assets/museum/pl008.webp',
  './assets/museum/pl009.webp',
  './assets/museum/pl010.webp',
  './assets/museum/pl011.webp',
  './assets/museum/pl012.webp',
  './assets/museum/pl013.webp',
  './assets/museum/pl014.webp',
  './assets/museum/pl015.webp',
  './assets/museum/pl016.webp',
  './assets/museum/pl017.webp',
  './assets/museum/pl018.webp',
  './assets/museum/pl019.webp',
  './assets/museum/pl020.webp',
  './assets/museum/pl021.webp',
  './assets/museum/pl022.webp',
  './assets/museum/pl023.webp',
  './assets/museum/pl024.webp',
  './assets/museum/pl025.webp',
  './assets/museum/pl026.webp',
  './assets/museum/pl027.webp',
  './assets/museum/pl028.webp',
  './assets/museum/pl029.webp',
  './assets/museum/pl030.webp',
  './assets/museum/pl031.webp',
  './assets/museum/pl032.webp',
  './assets/museum/pl033.webp',
  './assets/museum/pl034.webp',
  './assets/museum/pl035.webp',
  './assets/museum/pl036.webp',
  './assets/museum/pl037.webp',
  './assets/museum/pl038.webp',
  './assets/museum/pl039.webp',
  './assets/museum/pl040.webp',
  './assets/museum/pl041.webp',
  './assets/museum/pl042.webp',
  './assets/museum/pl043.webp',
  './assets/museum/pl044.webp',
  './assets/museum/pl045.webp',
  './assets/museum/pl046.webp',
  './assets/museum/pl047.webp',
  './assets/museum/pl048.webp',
  './assets/museum/pl049.webp',
  './assets/museum/pl050.webp',
  './assets/museum/pl051.webp',
  './assets/museum/pl052.webp',
  './assets/museum/pl053.webp',
  './assets/museum/pl054.webp',
  './assets/museum/pl055.webp',
  './assets/museum/pl056.webp',
  './assets/museum/pl057.webp',
  './assets/museum/pl058.webp',
  './assets/museum/pl059.webp',
  './assets/museum/pl060.webp',
  './assets/museum/pl061.webp',
  './assets/museum/pl062.webp',
  './assets/museum/pl063.webp',
  './assets/museum/pl064.webp',
  './assets/museum/pl065.webp',
  './assets/museum/pl066.webp',
  './assets/museum/pl067.webp',
  './assets/museum/pl068.webp',
  './assets/museum/pl069.webp',
  './assets/museum/pl070.webp',
  './assets/museum/pl071.webp',
  './assets/museum/pl072.webp',
  './assets/museum/pl073.webp',
  './assets/museum/pl074.webp',
  './assets/museum/pl075.webp',
  './assets/museum/pl076.webp',
  './assets/museum/pl077.webp',
  './assets/museum/pl078.webp',
  './assets/museum/pl079.webp',
  './assets/museum/pl080.webp',
  './assets/museum/rel01.webp',
  './assets/museum/rel02.webp',
  './assets/museum/rel03.webp',
  './assets/museum/rel04.webp',
  './assets/museum/rel05.webp',
  './assets/museum/rel06.webp',
  './assets/museum/rel07.webp',
  './assets/museum/rel08.webp',
  './assets/museum/rel09.webp',
  './assets/museum/rel10.webp',
  './assets/museum/rel11.webp',
  './assets/museum/rel12.webp',
  './assets/museum/rel13.webp',
  './assets/museum/rel14.webp',
  './assets/museum/rel15.webp',
  './assets/museum/sea001.webp',
  './assets/museum/sea002.webp',
  './assets/museum/sea003.webp',
  './assets/museum/sea004.webp',
  './assets/museum/sea005.webp',
  './assets/museum/sea006.webp',
  './assets/museum/sea007.webp',
  './assets/museum/sea008.webp',
  './assets/museum/sea009.webp',
  './assets/museum/sea010.webp',
  './assets/museum/sea011.webp',
  './assets/museum/sea012.webp',
  './assets/museum/sea013.webp',
  './assets/museum/sea014.webp',
  './assets/museum/sea015.webp',
  './assets/museum/sea016.webp',
  './assets/museum/sea017.webp',
  './assets/museum/sea018.webp',
  './assets/museum/sea019.webp',
  './assets/museum/sea020.webp',
  './assets/museum/sea021.webp',
  './assets/museum/sea022.webp',
  './assets/museum/sea023.webp',
  './assets/museum/sea024.webp',
  './assets/museum/sea025.webp',
  './assets/museum/sea026.webp',
  './assets/museum/sea027.webp',
  './assets/museum/sea028.webp',
  './assets/museum/sea029.webp',
  './assets/museum/sea030.webp',
  './assets/museum/sea031.webp',
  './assets/museum/sea032.webp',
  './assets/museum/sea033.webp',
  './assets/museum/sea034.webp',
  './assets/museum/sea035.webp',
  './assets/museum/sea036.webp',
  './assets/museum/sea037.webp',
  './assets/museum/sea038.webp',
  './assets/museum/sea039.webp',
  './assets/museum/sea040.webp',
  './assets/museum/sea041.webp',
  './assets/museum/sea042.webp',
  './assets/museum/sea043.webp',
  './assets/museum/sea044.webp',
  './assets/museum/sea045.webp',
  './assets/museum/sea046.webp',
  './assets/museum/sea047.webp',
  './assets/museum/sea048.webp',
  './assets/museum/sea049.webp',
  './assets/museum/sea050.webp',
  './assets/museum/sea051.webp',
  './assets/museum/sea052.webp',
  './assets/museum/sea053.webp',
  './assets/museum/sea054.webp',
  './assets/museum/sea055.webp',
  './assets/museum/sea056.webp',
  './assets/museum/sea057.webp',
  './assets/museum/sea058.webp',
  './assets/museum/sea059.webp',
  './assets/museum/sea060.webp',
  './assets/museum/sea061.webp',
  './assets/museum/sea062.webp',
  './assets/museum/sea063.webp',
  './assets/museum/sea064.webp',
  './assets/museum/sea065.webp',
  './assets/museum/sea066.webp',
  './assets/museum/sea067.webp',
  './assets/museum/sea068.webp',
  './assets/museum/sea069.webp',
  './assets/museum/sea070.webp',
  './assets/museum/sea071.webp',
  './assets/museum/sea072.webp',
  './assets/museum/sea073.webp',
  './assets/museum/sea074.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 한 파일이 실패해도 설치는 계속되도록 개별로 담습니다.
    const results = await Promise.all(PRECACHE.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
        return true;
      } catch (e) { return false; }
    }));
    // 새 워커를 바로 대기열에 올려 다음 접속 때 자동 반영되게 합니다.
    await self.skipWaiting();
    /* 박물관 그림 310장 — 버전과 따로 두는 MUSEUM_CACHE 에 '아직 없는 것만' 6장씩 담습니다.
       (버전을 올려도 이미 받아 둔 8.5MB를 다시 받지 않는다 — 3단계-B 최적화) */
    try {
      const mc = await caches.open(MUSEUM_CACHE);
      for (let i = 0; i < PRECACHE_MUSEUM.length; i += 6) {
        await Promise.all(PRECACHE_MUSEUM.slice(i, i + 6).map(async (url) => {
          try {
            if (await mc.match(url, { ignoreSearch: true })) return true;
            const res = await fetch(url);
            if (res && (res.ok || res.type === 'opaque')) await mc.put(url, res.clone());
            return true;
          } catch (e) { return false; }
        }));
      }
    } catch (e) { }
    return results;
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => (k !== CACHE_NAME && k.indexOf('jms-space-') === 0) ? caches.delete(k) : null));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (e) { }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function isHTML(url, request) {
  if (request.mode === 'navigate') return true;
  return url.pathname.endsWith('/') || url.pathname.endsWith('.html');
}

/* 42차 — 항상 최신을 먼저 받는 대상 */
function isNetworkFirst(url, request) {
  if (isHTML(url, request)) return true;
  if (url.pathname.indexOf('/assets/cries/') >= 0) return true;
  return /\.(?:js|css|json|webmanifest|woff2?|ttf)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /* ── 울음 파일: Network-First + ?v=42 를 캐시 키에 포함 ───────────────
     · <audio> 는 Range(206)로 요청하기 때문에 206 조각은 캐시하지 않는다.
       (조각을 캐시하면 다음 재생이 깨진다)
     · 그래서 버전 쿼리를 붙인 전체 URL로 한 번 받아(200) 캐시에 담고 그대로 돌려준다. */
  if (url.pathname.indexOf('/assets/cries/') >= 0) {
    const key = url.origin + url.pathname + (url.search || '');
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const res = await fetch(new Request(key, { cache: 'no-store' }));
        if (res && res.ok && res.status === 200) cache.put(key, res.clone());
        return res;
      } catch (e) {
        const hit = await cache.match(key) || await cache.match(url.origin + url.pathname, { ignoreSearch: true });
        if (hit) return hit;
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  /* ── 화면·코드·자료: Network-First (최신 먼저, 오프라인이면 캐시) ───── */
  if (isNetworkFirst(url, request)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const res = await fetch(request, { cache: 'no-store' });
        if (res && res.ok) {
          cache.put(request, res.clone());
          return res;
        }
        throw new Error('bad response');
      } catch (e) {
        let hit = await cache.match(request, { ignoreSearch: true });
        if (!hit) { try { const oq = await caches.open(OFFLINE_Q_CACHE); hit = await oq.match(request, { ignoreSearch: true }); } catch (e2) { } }
        if (hit) return hit;
        if (isHTML(url, request)) {
          const home = await cache.match('./index.html');
          if (home) return home;
          return new Response('<h1>오프라인</h1><p>아직 저장된 화면이 없어요. 인터넷에 연결해 한 번 열어 주세요.</p>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 200 });
        }
        /* 4단계 — 오프라인에서 아직 받지 않은 문제 파일: 콘솔에 원시 504 오류를 남기지 않도록
           200 + X-Offline-Miss 헤더로 알린다(앱은 이 헤더를 보고 조용히 '아직 없음'으로 처리) */
        if (url.pathname.indexOf('/assets/questions/') >= 0) {
          return new Response('', { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Offline-Miss': '1' } });
        }
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  // 그 밖의 파일(그림 등): 캐시를 먼저 쓰고, 뒤에서 조용히 새 버전으로 갱신합니다.
  // 3단계-B — ignoreSearch: true : ?v=1 같은 쿼리가 붙은 그림 요청(mario_armB.webp?v=1 등)도
  //   프리캐시해 둔 같은 경로 그림을 바로 찾습니다. (HTML·JS·JSON·울음 파일은 위 Network-First 가 먼저 처리)
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    let hit = await cache.match(request, { ignoreSearch: true });
    if (!hit) {
      try { const mc = await caches.open(MUSEUM_CACHE); hit = await mc.match(request, { ignoreSearch: true }); } catch (e) { }
    }
    const isMuseum = url.pathname.indexOf('/assets/museum/') >= 0;
    const network = fetch(request).then(async (res) => {
      if (res && res.ok) {
        if (isMuseum) { try { const mc = await caches.open(MUSEUM_CACHE); mc.put(request, res.clone()); } catch (e) { } }
        else cache.put(request, res.clone());
      }
      return res;
    }).catch(() => null);
    return hit || (await network) || new Response('', { status: 504 });
  })());
});
