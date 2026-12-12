# COURTSIDE · NBA 마이커리어 5.8 베타

내 유니폼의 등번호를 고른 날부터 은퇴할 때까지, 한 선수의 입장에서 살아가는 한국어 농구 시뮬레이션이다. 선수가 코트에서 직접 판단하고 구단은 로테이션, 드래프트, 이적을 결정한다. NBA에 입성한 뒤에도 시즌은 계속된다.

[실행 파일](play/COURTSIDE.html) · [플레이 가이드](docs/HOW_TO_PLAY.md) · [설계와 적용 범위](docs/ENGINE.md) · [검증 결과](docs/VERIFICATION.md) · [4.2 대조표](docs/REFERENCE_MAP.md)

![미국 선수 랜덤 프로필 예시 · 클리블랜드 출신 15세 스몰 포워드](docs/screens/usa-start.png)

[휴대폰에서 선수 만들기](docs/screens/usa-mobile.png) · [모바일 홈](docs/screens/home390.png) · [NBA 경기 중 선택과 박스스코어](docs/screens/nba-read.png) · [성장 기록](docs/screens/growth-panel.png) · [세 선수의 성장 경로](docs/results/paths.svg)

## 바로 시작하기

1. [COURTSIDE.html](play/COURTSIDE.html)에서 **Download raw file**을 눌러 파일을 저장한다. GitHub의 코드 보기 화면에서는 게임이 시작되지 않는다.
2. 다운로드한 HTML을 최신 Chrome이나 Edge에서 연다. 설치, 계정, API 키가 필요 없다. 로컬 파일 접근이나 저장소가 제한된 환경에서는 아래 로컬 서버 방식을 쓴다.
3. **커리어 시작 → 다음 경기까지 → 직접 → 경기 시작** 순으로 선택한다. 첫날부터 뛰고 싶으면 **훈련 → 5대5 연습 시작**을 선택한다.
4. 본인 선수만 조작한다. 공격과 수비에 참여할 때마다 전술 배치도와 남은 시간을 보고 선택한다. 경기 중에 자동 진행으로 바꿀 수 있다.

새 커리어를 열면 미국 국적 선수가 한 명 뽑힌다. 이름, 미국 출생지, 나이, 체격, 포지션, 첫 소속, 배경, 시작 연도와 난이도까지 모두 무작위다. **랜덤 프로필**을 누르면 다시 뽑고 **되돌리기**를 누르면 직전 선수로 돌아간다. 원하는 항목을 직접 바꾼 뒤 시작해도 된다. 저장된 선수가 있다면 **설정 → 새 커리어**에서 시작한다.

**2026–27 NBA GM 로스터로 변경**을 누르면 뽑은 선수를 유지하면서 시작 연도를 바꾼다. 다른 연도의 NBA 명단은 가상이다. 1인칭은 내 선수의 선택권과 회고 시점을 뜻한다. 경기 화면은 2D 전술판과 텍스트를 쓴다.

## 커리어에서 할 수 있는 일

- 처음에는 훈련과 학업, 팀 내 경쟁에 집중한다. 출전하지 못한 기간에는 팀 연습으로 실전 감각을 쌓을 수 있다.
- **내 선수 → 나의 성장 기록**에서 순발력, 힘과 지구력, 기술, 판단과 멘탈을 비교한다. 영역을 누르면 세부 능력치가 열리고, 슬라이더로 예전 측정일을 고를 수 있다. 선수마다 성장 시기와 훈련 효과가 다르다. 잘하는 기술도 꾸준히 연습하면 조금씩 더 나아질 수 있다.
- AAU와 대학 영입, 편입, 드래프트 참가와 철회, 지명·미지명 이후의 진로를 선택한다. 해외에서 뛰다 NBA에 도전할 수도 있다.
- NBA 30개 팀이 팀당 82경기, 플레이인, 플레이오프와 결승을 치른다. 계약, 옵션, 방출, 트레이드, 투웨이와 G리그 파견이 이어진다.
- 선수의 성장 그래프, 시즌별 소속과 경기 성적, 리그 수상자와 우승팀을 기록한다. 은퇴하면 세계를 계속 진행하거나 새 슬롯에서 같은 리그의 다음 선수를 만든다.

## 저장과 이동

매 행동이 끝나면 현재 브라우저의 IndexedDB에 저장한다. **설정 → 세이브 관리**에서 직전 자동 저장, 수동 체크포인트, JSON 내보내기와 가져오기를 사용한다. 복원과 가져오기는 새 슬롯을 만든다. 시크릿 모드나 브라우저 데이터 삭제, 파일 위치 또는 접속 주소 변경에 대비해 중요할 때 JSON을 따로 보관한다.

저장 형식 580은 불러올 때 581로 자동 변환한다. 기존 잠재력과 측정 기록을 보존한다. 구버전으로 돌아갈 계획이라면 업데이트 전에 전체 JSON을 보관한다. 580 앱은 581 저장본을 읽을 수 없다.

전체 세이브에는 개인 설정과 숨은 성장 정보가 들어 있다. 다른 사람에게 성적을 보여줄 때는 **역사관 → 공개 기록 내보내기**를 쓴다. 이전 3대3 Python 또는 문서형 4.2 세이브와는 호환되지 않는다.

## 개발하기

저장소 루트에서 실행한다. Node.js 24와 npm 11에서 확인했다.

```sh
cd 'nba마커 게임엔진/app'
npm ci
npm run dev
```

터미널에 표시된 로컬 주소로 들어간다. 일반 배포 파일은 `npm run build`가 `app/dist`에 만든다. 단일 파일은 `npm run release:html`이 `app/dist/offline/index.html`과 `play/COURTSIDE.html`에 같은 내용으로 생성한다. 일반 빌드가 dist를 비우므로 두 빌드를 함께 만들 때는 일반 빌드를 먼저 실행한다.

```sh
npm run check:rules
npm run format:check
npm test
npm run build
npm run release:html
npm run test:e2e
npm run test:profiles
npm run test:growth
npm run balance -- 50
npm run test:matrix -- 30 4
npm run test:paths -- 20
```

Chromium이 없다면 브라우저 테스트 전에 `npx playwright install chromium`을 실행한다. Linux에서는 `/usr/bin/chromium`을 자동 선택하고 다른 위치는 `CHROMIUM_PATH`로 지정한다. `PLAYWRIGHT_BUILD=1`로 실행하면 배포 빌드를 검사한다. 개발용 서사 서버는 기본적으로 꺼져 있으며 별도 설정은 [엔진 문서](docs/ENGINE.md)에 있다.

## 자료와 버전

[원래 4.2 규칙](../rules/MYCAREER_4.2_Master_Rules_KO.txt)과 [5.0 설계](RULES_5.0.md)는 기획 기준이다. [3대3 터미널 버전](archive/3v3/README.md)은 별도 보관한다. 새 앱의 실제 동작과 생략한 내용은 [엔진 문서](docs/ENGINE.md)와 [검증 결과](docs/VERIFICATION.md)에 기록했다.

2026년 시작 시 [NBA GM 프로젝트의 고정 데이터](https://github.com/dkwkr13-del/nba-gm-/blob/ea71ee066fdd3ab377b36aebdff812618e1f1650/data/leagueData.json)를 사용한다. 공식 NBA 제품이 아니다. 구단 운영과 재정은 게임용 규칙이고 경기, 대화, 개인사, 거래와 이후의 역사는 가상이다. [서드파티 라이선스](app/src/data/THIRD_PARTY_NOTICES.txt)
