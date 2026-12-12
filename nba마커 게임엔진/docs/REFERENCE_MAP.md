# 4.2 원문과 5.8 구현 대조표

이 표는 설계 의도와 관련 코드·검증 파일을 찾아보는 색인이다. 원문 테스트는 여러 조건을 한 항목에 묶은 계획이다. 연결된 단위 테스트가 성공해도 해당 항목 전체가 통과했다는 뜻은 아니다. 실제 실행 수치와 한계는 [검증 보고서](VERIFICATION.md)에 있다.

원본 SHA-256  578956d92b2895449054f356c8e412e3d7d6c8021b7048ad586248b928662e62

| 영역 | 연결한 검증 파일 | 적용 범위와 한계 |
|---|---|---|
| 리그와 달력 | [world](../app/tests/world.test.ts) · [season](../app/tests/season.test.ts) | 독립 일정, 플레이인, 결승. 확장과 구단 연고 이전은 보류 |
| 코트와 기록 | [match](../app/tests/match.test.ts) · [basketball](../app/tests/basketball.test.ts) · [reads](../app/tests/reads.test.ts) · [practice](../app/tests/practice.test.ts) | 실시간 선택, 공격권과 스코어 검산. 배경 경기는 축약 |
| 성장과 건강 | [talent](../app/tests/talent.test.ts) · [growth](../app/tests/growth.test.ts) · [growthCurve](../app/tests/growthCurve.test.ts) · [development](../app/tests/development.test.ts) · [style](../app/tests/style.test.ts) · [pace](../app/tests/pace.test.ts) | 잠재력 분포, 연령별 성장률, 스킬별 소프트 캡, 월별 측정과 재활. 의학적 진단 모델은 보류 |
| 선수 진로 | [career](../app/tests/career.test.ts) · [pathways](../app/tests/pathways.test.ts) · [summer](../app/tests/summer.test.ts) | 학교·해외·NBA 경로, 임시 파견. 실제 대학별 장학 정원은 보류 |
| 신인과 세대교체 | [market](../app/tests/market.test.ts) · [leagueArchive](../app/tests/leagueArchive.test.ts) · [awards](../app/tests/awards.test.ts) | 스카우팅과 드래프트, 기수 추적. 공식 유망주 평가 검증은 보류 |
| 구단 의사결정 | [market](../app/tests/market.test.ts) · [transactions](../app/tests/transactions.test.ts) · [office](../app/tests/office.test.ts) | 계약·거래·캡·지명권의 게임 규칙. 전체 단체협약과 실제 권리 이관은 보류 |
| 인물과 생활 | [life](../app/tests/life.test.ts) · [chronicle](../app/tests/chronicle.test.ts) | 약속과 개인 일정, 가족 선택. 모든 인물의 독립 일과는 보류 |
| 개인 재정 | [life](../app/tests/life.test.ts) | 급여·세금·광고 수입·자산. 대출과 신탁별 복식부기는 보류 |
| 서사와 목표 | [chronicle](../app/tests/chronicle.test.ts) · [narrative](../app/tests/narrative.test.ts) · [api](../app/tests/api.test.ts) | 일지, 인터뷰와 목표, 선택형 텍스트. 장편 생성 품질 검증은 보류 |
| 저장과 분기 | [save](../app/tests/save.test.ts) · [export](../app/tests/export.test.ts) · [legacy](../app/tests/legacy.test.ts) | 체크섬, 리비전, 체크포인트. 구버전 원장 이전은 보류 |
| 기록 보존 | [leagueArchive](../app/tests/leagueArchive.test.ts) · [export](../app/tests/export.test.ts) · [awards](../app/tests/awards.test.ts) · [legacy](../app/tests/legacy.test.ts) | 게임과 연도별 기록, 명예의 전당과 새 선수. 모든 경기 장면의 영구 보관은 보류 |
| 시간과 선택 | [career](../app/tests/career.test.ts) · [pace](../app/tests/pace.test.ts) · [export](../app/tests/export.test.ts) | 중요 결정 중단, 자동 진행과 설정 |
| 출처와 버전 | [world](../app/tests/world.test.ts) · [awards](../app/tests/awards.test.ts) | GM 스냅샷의 원본 해시와 가상 세계 분리. 실제 규정의 효력일 대조는 보류 |
| 문서와 감사 | [reference-map](../app/scripts/reference-map.mjs) | 원문 해시 및 번호 대조. 과거 파일 이전과 원문 시나리오 전체 감사는 보류 |
| 장기 검증 | [balance](../app/scripts/balance.ts) · [career-matrix](../app/scripts/career-matrix.ts) | 세 고정 시드의 장기 검증과 다양한 프로필 검증. 실제 리그 분포 적합성은 미확정 |

## 규칙 184개

| 원문 | 주제 | 관련 영역 |
|---|---|---|
| [01](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L877) | 독립적인 농구 세계 | 리그와 달력 |
| [02](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L880) | 현실 기준일과 연속 시간 | 리그와 달력 |
| [03](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L883) | 경기 모델과 주인공 보정 금지 | 코트와 기록 |
| [04](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L886) | 개인 기록과 팀 득점 일치 | 코트와 기록 |
| [05](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L889) | 감독·전술·로테이션·역할 경쟁 | 코트와 기록 |
| [06](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L892) | 시즌·대회·플레이오프 | 리그와 달력 |
| [07](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L897) | 세분화된 선수 모델 | 성장과 건강 |
| [08](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L900) | 잠재력·아키타입·정보 비대칭 | 성장과 건강 |
| [09](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L903) | 현실적인 연령별 발전과 은퇴 | 성장과 건강 |
| [10](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L906) | 훈련의 선택·비용·실패 | 성장과 건강 |
| [11](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L911) | 부위별 건강 원장 | 성장과 건강 |
| [12](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L914) | 리그 전체의 부하와 부상 난이도 | 성장과 건강 |
| [13](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L917) | 진단·재활·복귀·장기 후유증 | 성장과 건강 |
| [14](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L922) | 구단별 독립 GM/구단주 AI | 구단 의사결정 |
| [15](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L925) | 리그 경쟁력 순환과 로스터 turnover | 구단 의사결정 |
| [16](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L928) | 계약 생애주기와 FA 경쟁 | 구단 의사결정 |
| [17](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L931) | 트레이드와 협상 | 구단 의사결정 |
| [18](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L934) | 감독·단장·스태프·구단 권력 | 구단 의사결정 |
| [19](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L939) | 진로 사다리와 스카우팅 | 선수 진로 |
| [20](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L942) | 드래프트 클래스의 다양성과 실패 | 신인과 세대교체 |
| [21](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L945) | 비NBA 리그와 독립적인 세대 커리어 | 리그와 달력 |
| [22](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L950) | 성격과 인물의 독립적인 의지 | 인물과 생활 |
| [23](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L953) | 가족·친구·연애 관계의 장기 연속성 | 인물과 생활 |
| [24](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L956) | 라커룸 정치와 경쟁·신뢰 | 인물과 생활 |
| [25](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L959) | 인물 기억과 오래된 약속 | 인물과 생활 |
| [26](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L964) | 100% 장편 소설형 본편 | 서사와 목표 |
| [27](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L967) | 사건 연쇄와 결과의 지속성 | 서사와 목표 |
| [28](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L970) | 도파민·성장·난이도의 균형 | 서사와 목표 |
| [29](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L973) | 언론·팬·명성·정보 공개 | 서사와 목표 |
| [30](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L976) | 라이벌·기록·레거시와 장기 목표 | 기록 보존 |
| [31](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L981) | 팀 상승 효과의 실제 메커니즘 | 코트와 기록 |
| [32](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L984) | 동료의 성장과 역할 비용 | 인물과 생활 |
| [33](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L987) | 전술적 카운터와 기술의 한계 | 코트와 기록 |
| [34](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L992) | 연봉·수입·비용·순자산 회계 | 개인 재정 |
| [35](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L995) | 소비·주택·차량·유동성 | 개인 재정 |
| [36](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L998) | 투자·사업·경제 변동 | 개인 재정 |
| [37](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1001) | NIL·스폰서·농구화·브랜드 | 개인 재정 |
| [38](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1004) | 자선재단·가족신탁·장학사업 | 개인 재정 |
| [39](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1007) | 아카데미·멘토·후배 교육 | 개인 재정 |
| [40](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1010) | 생활·가족·농구의 균형 | 인물과 생활 |
| [41](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1015) | 적용 연도별 CBA와 사무국 거버넌스 | 구단 의사결정 |
| [42](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1018) | 드래프트 로터리·올스타·경기 규정 개편 | 신인과 세대교체 |
| [43](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1021) | 리그 확장·이전·컨퍼런스 재편 | 리그와 달력 |
| [44](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1024) | 국가대표와 국제대회 | 리그와 달력 |
| [45](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1027) | 은퇴·역사 평가·다음 세대 | 기록 보존 |
| [46](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1032) | 변경 불가능한 과거 원장과 감사 기록 | 저장과 분기 |
| [47](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1035) | 매 시즌·오프시즌 체크포인트 | 저장과 분기 |
| [48](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1038) | 정합성 검증 및 실행 투명성 | 저장과 분기 |
| [49](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1041) | 중요한 선택만, 클릭형 선택지 재제시 | 시간과 선택 |
| [50](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1044) | 진행 속도·재현·난이도 운영 | 시간과 선택 |
| [51](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1049) | 샐러리캡은 소프트캡 | 구단 의사결정 |
| [52](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1052) | 우승 욕구와 구단주별 실질 지출 | 구단 의사결정 |
| [53](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1055) | 사치세·반복 납세·에이프런의 실제 대가 | 구단 의사결정 |
| [54](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1058) | 시즌별 캡 성장과 계약 시장 상승 | 구단 의사결정 |
| [55](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1061) | 계약 잉여가치의 동적 평가 | 구단 의사결정 |
| [56](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1064) | 미래 지명권·스왑·대형 트레이드 | 구단 의사결정 |
| [57](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1067) | 합법성의 사전 검증과 원장 복구 | 구단 의사결정 |
| [58](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1070) | 경쟁 입찰과 실패한 올인 | 구단 의사결정 |
| [59](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1073) | 시장·확장·경쟁력 변화의 경제적 연결 | 구단 의사결정 |
| [60](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L1076) | 매 시즌 구단 재정·픽·장기 밸런스 감사 | 구단 의사결정 |
| [61](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L588) | 실제 시작 게이트 | 문서와 감사 |
| [62](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L591) | 최근 3~5구간 반복 감사 | 서사와 목표 |
| [63](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L594) | 시즌을 상태 기반 사건 흐름으로 운영 | 리그와 달력 |
| [64](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L597) | 결과 고정과 난수 격리 | 저장과 분기 |
| [65](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L601) | 선수-라인업-포제션 결합 | 코트와 기록 |
| [66](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L604) | 슛·패스의 인과적 기록 | 코트와 기록 |
| [67](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L607) | 감독의 전술 플레이북과 상성 | 코트와 기록 |
| [68](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L610) | 경기 중 적응과 역적응 | 코트와 기록 |
| [69](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L613) | 로테이션·부하·파울·클러치 인과 | 코트와 기록 |
| [70](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L616) | 경기 변동성·슬럼프·핫 스트릭 | 코트와 기록 |
| [71](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L619) | 플레이오프 전용 시리즈 상태 | 리그와 달력 |
| [72](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L622) | 엔진 수준과 상세도 정책 | 코트와 기록 |
| [73](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L626) | 개별 성장곡선과 실제 숙련 상태 | 성장과 건강 |
| [74](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L629) | 훈련 선택의 실질적 자원 배분 | 성장과 건강 |
| [75](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L632) | 각성은 상태 전이, 확정 이벤트가 아니다 | 성장과 건강 |
| [76](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L635) | 고유 특성의 실행 가능한 정의 | 성장과 건강 |
| [77](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L638) | 특성 간 시너지와 중복 상한 | 성장과 건강 |
| [78](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L641) | 커리어 단계별 새로운 난제 | 선수 진로 |
| [79](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L644) | 실력과 결과, 성장의 여러 형태 | 성장과 건강 |
| [80](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L648) | 심리 상태의 지속성과 행동 효과 | 인물과 생활 |
| [81](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L651) | 신뢰·관계의 다차원 상태 | 인물과 생활 |
| [82](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L654) | 라커룸·감독 신뢰·권력 변화 | 인물과 생활 |
| [83](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L657) | 건강과 출전 위험의 경로 의존성 | 성장과 건강 |
| [84](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L660) | 독립적인 가족·친구·후배의 삶 | 인물과 생활 |
| [85](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L663) | 정보·미디어·명성의 실제 효과 | 서사와 목표 |
| [86](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L667) | 구단별 전략 상태의 실제 결정 | 구단 의사결정 |
| [87](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L670) | 시장의 경쟁입찰·상대 대안·시간 제약 | 구단 의사결정 |
| [88](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L673) | 재정·윈나우·권리 원장 유지 | 구단 의사결정 |
| [89](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L676) | 세대교체와 새로운 라이벌 | 신인과 세대교체 |
| [90](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L679) | 리그 시대의 변화와 규정의 실제 적용 | 리그와 달력 |
| [91](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L683) | 사건 발생 엔진 | 서사와 목표 |
| [92](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L686) | 장기 복선의 저장과 회수 | 서사와 목표 |
| [93](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L689) | 장편 소설의 장면 중심 진행 | 서사와 목표 |
| [94](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L692) | 반복 방지의 구체적 집행 | 서사와 목표 |
| [95](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L695) | 도파민은 기회와 긴장, 결과의 불확실성에서 | 서사와 목표 |
| [96](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L698) | 의미 있는 선택만 활성화 | 서사와 목표 |
| [97](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L702) | 표와 원장의 분리 | 기록 보존 |
| [98](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L705) | 3.1에서 4.0으로 무손실 마이그레이션 | 저장과 분기 |
| [99](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L708) | 검증 증거와 적용 추적 | 문서와 감사 |
| [100](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L711) | 장기 품질 검증 및 완료 게이트 | 장기 검증 |
| [101](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L380) | 상태와 실행기의 분리, 실제 입력 계약 | 시간과 선택 |
| [102](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L384) | 결정론적 난수 및 커밋 트랜잭션 | 저장과 분기 |
| [103](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L388) | 경기·시즌 공동 원장 및 역할 기반 실행 | 코트와 기록 |
| [104](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L393) | 시즌 상태 전이와 장기 캘리브레이션 | 장기 검증 |
| [105](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L399) | 커리어 단계와 목표 그래프 | 선수 진로 |
| [106](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L402) | 사건 후보 → 검증 → 장면 선택 | 서사와 목표 |
| [107](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L406) | 장기 복선·재회·실패의 회수 | 서사와 목표 |
| [108](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L409) | 장편 소설 품질 및 정보 공개 경계 | 서사와 목표 |
| [109](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L415) | 인물 상태 및 독립 일정 | 인물과 생활 |
| [110](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L418) | 기억 원장과 관계 업데이트 | 인물과 생활 |
| [111](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L422) | 다회차 대화·협상·정보 불확실성 | 인물과 생활 |
| [112](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L426) | 약속·신뢰·갈등의 검증 가능한 결과 | 인물과 생활 |
| [113](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L431) | 다중 리그 달력과 독립 선수 풀 | 리그와 달력 |
| [114](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L435) | 리크루팅·NIL·편입·출전 경쟁 | 선수 진로 |
| [115](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L439) | 관측 기반 스카우팅·컴바인·드래프트 선언 | 신인과 세대교체 |
| [116](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L443) | 지명 이후 장기 공급·버스트·스틸 | 신인과 세대교체 |
| [117](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L449) | 초기 세계 스냅샷과 실제/가상 경계 | 출처와 버전 |
| [118](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L452) | 필드별 근거와 시점 관리(이중 시간) | 출처와 버전 |
| [119](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L455) | 데이터 수집·정규화·검증 파이프라인 | 출처와 버전 |
| [120](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L459) | 데이터 결손의 실행 제약 및 사용자 공개 | 출처와 버전 |
| [121](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L465) | 100+24개 규칙 추적표와 실행 증거 | 문서와 감사 |
| [122](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L469) | 무손실 4.0→4.1 마이그레이션 및 재개 | 저장과 분기 |
| [123](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L473) | 실행 게이트와 오류 격리 | 문서와 감사 |
| [124](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L477) | 후속 명령·사용자 제어·정확한 완료 보고 | 시간과 선택 |
| [125](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L268) | 진행 단위와 실제 중단 경계 | 시간과 선택 |
| [126](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L270) | 플레이어가 실제로 겪는 정보와 대화 | 서사와 목표 |
| [127](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L272) | 시즌 서사 밀도와 선택의 체감 | 서사와 목표 |
| [128](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L274) | 기록의 가독성과 공개 정보 카드 | 기록 보존 |
| [129](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L278) | 경기 시계·라인업·기록 일관성 | 코트와 기록 |
| [130](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L280) | 정규시즌·플레이오프 공통 전술 대응 | 코트와 기록 |
| [131](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L282) | 능력치 체계·아키타입·평가 척도 | 성장과 건강 |
| [132](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L284) | 변동성·기회·시대별 장기 밸런스 | 장기 검증 |
| [133](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L288) | 신체 성장과 측정의 불확실성 | 성장과 건강 |
| [134](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L290) | 훈련·성장·정체·쇠퇴의 자원 모델 | 성장과 건강 |
| [135](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L292) | 부상·재활·출전 제한·복귀 | 성장과 건강 |
| [136](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L294) | 비스타·경력 단절·프로 재진입 | 선수 진로 |
| [137](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L298) | 세계 범위 레지스트리와 동시 달력 | 리그와 달력 |
| [138](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L300) | 학교 운영·리크루팅·편입의 경쟁 | 선수 진로 |
| [139](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L302) | 드래프트 클래스·관측 평가·보드 | 신인과 세대교체 |
| [140](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L304) | 공급·고용·세대교체의 보존식 | 신인과 세대교체 |
| [141](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L308) | 독립 NPC의 일정·기억·행동 제약 | 인물과 생활 |
| [142](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L310) | 다회차 협상과 약속의 분쟁 처리 | 인물과 생활 |
| [143](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L312) | 구단 경쟁·CBA·재정과 권리의 원장 | 구단 의사결정 |
| [144](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L314) | 개인 재정·가족·은퇴 이후의 회계 | 개인 재정 |
| [145](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L318) | 실제 데이터의 증거·적용 시점·범위 | 출처와 버전 |
| [146](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L320) | 단일 확정 세이브·분기·이전·복구 | 저장과 분기 |
| [147](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L322) | 단계별 감사·누락 검출 및 실패 시 안전 진행 | 문서와 감사 |
| [148](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L324) | 출력 계약·후속 명령·사용자 모드 | 시간과 선택 |
| [149](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L18) | 능력·성향·역할의 분리와 평가 기준 | 코트와 기록 |
| [150](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L22) | 공 소유권과 행동 선택의 단일 사건 원장 | 코트와 기록 |
| [151](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L26) | 감독의 로테이션·상대 학습·전술 카운터 | 코트와 기록 |
| [152](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L30) | 변동성·스탯·고급 지표·경기 검산 | 코트와 기록 |
| [153](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L36) | 신체 발달·생물학적 성숙의 불확실성 | 성장과 건강 |
| [154](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L39) | 기술의 학습·전이·쇠퇴·개별 성장 | 성장과 건강 |
| [155](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L42) | 특성의 발견·압박 시험·정착·소멸 | 성장과 건강 |
| [156](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L45) | 부하·부상·재활·재취업의 상태 전이 | 성장과 건강 |
| [157](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L51) | 다중 리그 실행 범위·달력·등록 | 리그와 달력 |
| [158](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L54) | 고교·AAU·대학·해외 구단의 운영과 리크루팅 | 선수 진로 |
| [159](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L57) | 스카우팅·클래스·드래프트 보드·컴바인 | 신인과 세대교체 |
| [160](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L60) | 장기 선수 공급·직업 이동·클래스 결과 검증 | 신인과 세대교체 |
| [161](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L65) | 인물별 목표·시간·행동 선택 | 인물과 생활 |
| [162](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L68) | 장기 기억·관계·정보의 비대칭 | 인물과 생활 |
| [163](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L71) | 다회차 협상·제안 버전·경쟁입찰 | 구단 의사결정 |
| [164](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L74) | 약속·신뢰·갈등의 실제 검증 | 인물과 생활 |
| [165](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L79) | 커리어 목표 그래프와 단계 분기 | 서사와 목표 |
| [166](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L82) | 사건 발생과 장면 감독의 권한 분리 | 서사와 목표 |
| [167](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L85) | 소설 본편·선수의 체감·미디어 정보 | 서사와 목표 |
| [168](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L88) | 반복 감사·긴 호흡·선택 UI | 서사와 목표 |
| [169](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L93) | 독립 구단 전략과 승리/재건의 경제적 비용 | 구단 의사결정 |
| [170](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L96) | 계약 원장·합법성 검사·픽 권리 트랜잭션 | 구단 의사결정 |
| [171](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L99) | 시장 가격·협상 경쟁·계약 가치 | 구단 의사결정 |
| [172](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L102) | 리그 정책·로터리·수상·확장의 날짜별 규칙 | 리그와 달력 |
| [173](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L107) | 재정의 복식 관점과 유동성 | 개인 재정 |
| [174](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L110) | 브랜드·NIL·후원·사업·선수의 사회적 가치 | 개인 재정 |
| [175](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L113) | 가족·생활·독립 진로·국가대표 | 인물과 생활 |
| [176](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L116) | 커리어 종료·재정 전환·다음 세대 | 기록 보존 |
| [177](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L121) | 공통 데이터 계약·시간축·이벤트 우선순위 | 시간과 선택 |
| [178](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L124) | 난수·버전·원자적 커밋·실패 복구 | 저장과 분기 |
| [179](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L127) | 세이브 스키마·장기 저장·무손실 마이그레이션 | 저장과 분기 |
| [180](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L130) | 184개 규칙 추적·단계별 감사·장기 회귀 | 문서와 감사 |
| [181](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L135) | 기준일 스냅샷·출처 위계·실제/가상 분리 | 출처와 버전 |
| [182](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L138) | ETL·동일 인물 매칭·정규화·커버리지 | 출처와 버전 |
| [183](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L141) | 기록·능력치 추정·유망주의 표본 처리 | 출처와 버전 |
| [184](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L144) | 결손·상충·현행 규정의 사용 제한 | 출처와 버전 |

## 검증 계획 108개

| 원문 | 주제 | 관련 영역 |
|---|---|---|
| [T01](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L823) | 원문 보존 | 문서와 감사 |
| [T02](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L824) | 열람 게이트 | 문서와 감사 |
| [T03](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L825) | 세이브 무손실 | 저장과 분기 |
| [T04](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L826) | 결정 멱등성 | 저장과 분기 |
| [T05](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L827) | 일정 | 리그와 달력 |
| [T06](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L828) | 박스스코어 | 코트와 기록 |
| [T07](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L829) | 공동 생성 | 코트와 기록 |
| [T08](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L830) | 전술 A/B | 코트와 기록 |
| [T09](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L831) | 특성 A/B | 코트와 기록 |
| [T10](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L832) | 성장 A/B | 성장과 건강 |
| [T11](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L833) | 베테랑 | 성장과 건강 |
| [T12](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L834) | 부상 | 성장과 건강 |
| [T13](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L835) | 클러치/PO | 리그와 달력 |
| [T14](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L836) | 재현 | 저장과 분기 |
| [T15](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L837) | NPC 독립 | 인물과 생활 |
| [T16](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L838) | FA/트레이드 | 구단 의사결정 |
| [T17](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L839) | 윈나우 다양성 | 구단 의사결정 |
| [T18](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L840) | 세대교체 | 신인과 세대교체 |
| [T19](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L841) | 관계·복선 | 인물과 생활 |
| [T20](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L842) | 자산 | 개인 재정 |
| [T21](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L843) | 반복 감사 | 서사와 목표 |
| [T22](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L844) | 단계와 선택 | 선수 진로 |
| [T23](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L845) | 장기 테스트 | 장기 검증 |
| [T24](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L846) | 파일 저장 | 저장과 분기 |
| [T25](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L518) | 엔진 계약 | 시간과 선택 |
| [T26](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L519) | 난수 격리 | 저장과 분기 |
| [T27](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L520) | 트랜잭션 | 저장과 분기 |
| [T28](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L521) | 공동 경기 | 코트와 기록 |
| [T29](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L522) | 단계 변화 | 선수 진로 |
| [T30](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L523) | 디렉터 독립 | 서사와 목표 |
| [T31](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L524) | 복선 | 서사와 목표 |
| [T32](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L525) | 반복 방지 | 서사와 목표 |
| [T33](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L526) | NPC 독립 | 인물과 생활 |
| [T34](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L527) | 기억 | 인물과 생활 |
| [T35](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L528) | 협상 | 구단 의사결정 |
| [T36](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L529) | 약속 | 인물과 생활 |
| [T37](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L530) | 리그 일정 | 리그와 달력 |
| [T38](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L531) | 리크루팅 | 선수 진로 |
| [T39](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L532) | 스카우팅 | 신인과 세대교체 |
| [T40](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L533) | 유망주 장기 | 신인과 세대교체 |
| [T41](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L534) | 실제 데이터 날짜 | 출처와 버전 |
| [T42](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L535) | 데이터 계보 | 출처와 버전 |
| [T43](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L536) | 정원/권리 | 구단 의사결정 |
| [T44](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L537) | 자료 결손 | 출처와 버전 |
| [T45](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L538) | 원문 보존 | 문서와 감사 |
| [T46](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L539) | 세이브 마이그레이션 | 저장과 분기 |
| [T47](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L540) | 규칙 추적 | 문서와 감사 |
| [T48](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L541) | 중단/복원 | 저장과 분기 |
| [T49](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L333) | 중요 선택 | 시간과 선택 |
| [T50](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L334) | 정보 경계 | 시간과 선택 |
| [T51](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L335) | 서사 | 서사와 목표 |
| [T52](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L336) | 기록 | 기록 보존 |
| [T53](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L337) | 경기 | 코트와 기록 |
| [T54](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L338) | 전술 | 코트와 기록 |
| [T55](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L339) | 능력 | 코트와 기록 |
| [T56](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L340) | 밸런스 | 장기 검증 |
| [T57](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L341) | 신체 | 성장과 건강 |
| [T58](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L342) | 훈련 | 성장과 건강 |
| [T59](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L343) | 부상 | 성장과 건강 |
| [T60](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L344) | 진로 | 선수 진로 |
| [T61](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L345) | 리그 | 리그와 달력 |
| [T62](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L346) | 학교 | 선수 진로 |
| [T63](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L347) | 드래프트 | 신인과 세대교체 |
| [T64](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L348) | 공급 | 신인과 세대교체 |
| [T65](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L349) | NPC | 인물과 생활 |
| [T66](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L350) | 협상 | 구단 의사결정 |
| [T67](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L351) | 구단 | 구단 의사결정 |
| [T68](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L352) | 재정 | 개인 재정 |
| [T69](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L353) | 데이터 | 출처와 버전 |
| [T70](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L354) | 분기 | 저장과 분기 |
| [T71](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L355) | 감사 | 문서와 감사 |
| [T72](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L356) | 출력 | 시간과 선택 |
| [T73](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L204) | 능력/성향 | 코트와 기록 |
| [T74](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L205) | 포제션 | 코트와 기록 |
| [T75](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L206) | 전술 | 코트와 기록 |
| [T76](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L207) | 기록 | 코트와 기록 |
| [T77](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L208) | 신체 | 성장과 건강 |
| [T78](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L209) | 성장 | 성장과 건강 |
| [T79](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L210) | 각성 | 성장과 건강 |
| [T80](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L211) | 건강 | 성장과 건강 |
| [T81](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L212) | 달력 | 리그와 달력 |
| [T82](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L213) | 영입 | 선수 진로 |
| [T83](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L214) | 스카우팅 | 신인과 세대교체 |
| [T84](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L215) | 공급 | 신인과 세대교체 |
| [T85](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L216) | NPC | 인물과 생활 |
| [T86](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L217) | 기억 | 인물과 생활 |
| [T87](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L218) | 협상 | 구단 의사결정 |
| [T88](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L219) | 약속 | 인물과 생활 |
| [T89](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L220) | 목표 | 선수 진로 |
| [T90](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L221) | 사건 | 서사와 목표 |
| [T91](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L222) | 소설 | 서사와 목표 |
| [T92](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L223) | 반복 | 서사와 목표 |
| [T93](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L224) | 구단 | 구단 의사결정 |
| [T94](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L225) | 계약/픽 | 구단 의사결정 |
| [T95](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L226) | 시장 | 구단 의사결정 |
| [T96](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L227) | 제도 | 구단 의사결정 |
| [T97](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L228) | 회계 | 개인 재정 |
| [T98](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L229) | 브랜드 | 개인 재정 |
| [T99](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L230) | 생활 | 인물과 생활 |
| [T100](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L231) | 은퇴 | 기록 보존 |
| [T101](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L232) | 통합 | 시간과 선택 |
| [T102](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L233) | 트랜잭션 | 저장과 분기 |
| [T103](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L234) | 저장 | 저장과 분기 |
| [T104](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L235) | 감사 | 문서와 감사 |
| [T105](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L236) | 출처 | 출처와 버전 |
| [T106](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L237) | ETL | 출처와 버전 |
| [T107](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L238) | 평가 | 출처와 버전 |
| [T108](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L239) | 결손 | 출처와 버전 |

## 통합 시나리오 6개

| 원문 | 주제 | 관련 영역 |
|---|---|---|
| [X1](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L242) | 고교 장신 유망주 | 선수 진로 |
| [X2](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L243) | 전술 대응 | 코트와 기록 |
| [X3](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L244) | 부상과 계약 | 성장과 건강 |
| [X4](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L245) | 마감일 | 구단 의사결정 |
| [X5](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L246) | 은퇴 후 | 기록 보존 |
| [X6](../../rules/MYCAREER_4.2_Master_Rules_KO.txt#L247) | 끊김 복구 | 저장과 분기 |
