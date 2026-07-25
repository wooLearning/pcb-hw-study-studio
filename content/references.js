export const referenceParts = [
  {
    id: "part-9",
    number: "09",
    title: "참고 도구",
    description: "공식, 용어, 체크리스트와 신뢰할 수 있는 다음 학습 자료를 모읍니다.",
    chapters: [
      {
        id: "formula-sheet",
        title: "공식·단위 치트시트",
        summary:
          "자주 쓰는 식을 물리적 의미, 단위와 적용 조건과 함께 한곳에 정리합니다.",
        searchText: "formula cheat sheet equation unit 공식 치트시트 단위",
        duration: "참고용",
        level: "전체",
        blocks: [
          {
            type: "key",
            title: "숫자를 넣기 전에 단위와 가정을 씁니다.",
            text:
              "근사식은 빠른 판단에 유용하지만 정확도와 적용 범위를 함께 표시해야 합니다. 계산 결과의 자릿수보다 입력 공차와 모델 오차가 더 클 수 있습니다.",
          },
          {
            type: "table",
            title: "회로와 에너지",
            columns: ["관계", "식", "조건·단위"],
            rows: [
              ["옴의 법칙", "V = IR", "선형 저항, V/A/Ω"],
              ["전력", "P = VI = I²R = V²/R", "수동부호 규약, W"],
              ["커패시터", "i = C·dv/dt", "F, V/s → A"],
              ["인덕터", "v = L·di/dt", "H, A/s → V"],
              ["저장 에너지", "EC=½CV², EL=½LI²", "J"],
              ["1차 시정수", "τRC=RTHC, τRL=L/RTH", "s"],
            ],
          },
          {
            type: "table",
            title: "주파수와 전송선로",
            columns: ["관계", "식", "조건·단위"],
            rows: [
              ["주기", "T = 1/f", "s, Hz"],
              ["C 임피던스", "ZC = 1/(jωC)", "사인파 정상상태"],
              ["L 임피던스", "ZL = jωL", "사인파 정상상태"],
              ["LC 공진", "f0 = 1/(2π√LC)", "이상화 LC"],
              ["반사계수", "Γ=(ZL−Z0)/(ZL+Z0)", "선로-부하 경계"],
              ["상승시간", "tr≈0.35/BW", "단일극 근사"],
            ],
          },
          {
            type: "table",
            title: "전원과 계측",
            columns: ["관계", "식", "조건·단위"],
            rows: [
              ["목표 임피던스", "Ztarget=ΔVallow/ΔIstep", "1차 PDN 목표, Ω"],
              ["기생 L 전압", "V=L·di/dt", "H·A/s = V"],
              ["자기공진", "fSRF≈1/(2π√(ESL·C))", "단순 등가모델"],
              ["측정 상승시간", "trm≈√(trs²+tro²+trp²)", "유사 단일극 근사"],
              ["dB 전압비", "20log10(V2/V1)", "동일 임피던스"],
              ["dB 전력비", "10log10(P2/P1)", "전력비"],
            ],
          },
        ],
      },
      {
        id: "glossary",
        title: "PCB HW 용어집",
        summary:
          "한글·영문 용어를 검색 가능한 짧은 정의와 함께 정리합니다.",
        searchText: "glossary terminology 용어집",
        duration: "참고용",
        level: "전체",
        blocks: [
          {
            type: "key",
            title: "같은 단어도 문맥에 따라 모델이 달라집니다.",
            text:
              "특히 ground, impedance, bandwidth, noise는 하나의 숫자나 장소가 아니라 주파수와 관측 위치를 포함해 사용합니다.",
          },
          {
            type: "table",
            title: "회로·PCB",
            columns: ["용어", "영문", "짧은 정의"],
            rows: [
              ["기준면", "reference plane", "신호의 장과 리턴 경로를 형성하는 인접 도체면"],
              ["리턴 패스", "return path", "소스에서 나간 전류가 소스로 돌아오는 전체 경로"],
              ["스택업", "stackup", "PCB 도체·유전체 층의 순서와 두께 구조"],
              ["비아 스텁", "via stub", "신호 전파에 쓰이지 않고 남은 비아 구간"],
              ["특성 임피던스", "characteristic impedance", "진행파의 전압/전류 비"],
              ["전기적 길이", "electrical length", "전파 지연을 신호 변화시간 또는 위상과 비교한 길이"],
            ],
          },
          {
            type: "table",
            title: "SI·PI·EMC",
            columns: ["용어", "영문", "짧은 정의"],
            rows: [
              ["반사", "reflection", "임피던스 불연속에서 되돌아오는 파"],
              ["크로스토크", "crosstalk", "인접 회로의 장 결합으로 유도된 원치 않는 신호"],
              ["PDN", "power delivery network", "레귤레이터부터 부하까지의 전원·리턴망"],
              ["자기공진", "self resonance", "부품 C와 ESL의 리액턴스가 같아지는 공진"],
              ["공통모드", "common mode", "여러 도체에 같은 방향으로 나타나는 전압·전류 성분"],
              ["내성", "immunity", "외부 전자기 교란에서도 요구 기능을 유지하는 능력"],
            ],
          },
          {
            type: "table",
            title: "계측·검증",
            columns: ["용어", "영문", "짧은 정의"],
            rows: [
              ["프로브 부하", "probe loading", "프로브 입력 R/C/L이 DUT 동작을 바꾸는 효과"],
              ["에일리어싱", "aliasing", "부족한 샘플링으로 다른 주파수처럼 보이는 현상"],
              ["트리거", "trigger", "파형 획득의 시간 기준을 정하는 조건"],
              ["bring-up", "board bring-up", "새 보드에 처음 전원을 넣고 기본 기능을 확인하는 과정"],
              ["golden board", "golden board", "정상 비교 기준으로 관리된 양품 보드"],
              ["프리컴플라이언스", "pre-compliance", "정식 시험 전 위험과 개선 방향을 보는 사전 평가"],
            ],
          },
        ],
      },
      {
        id: "references",
        title: "더 깊이 공부할 공식 자료",
        summary:
          "본문의 핵심 원칙을 교차검증하고 다음 학습으로 이어갈 수 있는 공개 기술 자료를 엄선했습니다.",
        searchText: "reference source Tektronix TI Analog Devices Keysight NASA 참고자료 출처",
        duration: "참고용",
        level: "전체",
        blocks: [
          {
            type: "key",
            title: "출처의 결론보다 적용 조건과 측정 구성을 읽습니다.",
            text:
              "업체 application note는 유용하지만 특정 제품·구조를 가정할 수 있습니다. 서로 다른 출처와 데이터시트, 실제 측정을 비교해 사용하세요.",
          },
          {
            type: "sources",
            title: "계측과 프로빙",
            items: [
              {
                label: "Tektronix · ABCs of Probes Primer",
                url: "https://www.tek.com/en/documents/whitepaper/abcs-probes-primer",
                note: "프로브 부하, 대역폭, 접지 리드 인덕턴스와 링잉",
              },
              {
                label: "Tektronix · Accurate Voltage Measurements on Power Supplies",
                url: "https://www.tek.com/en/documents/application-note/probing-techniques-accurate-voltage-measurements-power-converters-oscillos",
                note: "전원 파형 프로빙과 짧은 접지 경로",
              },
              {
                label: "Keysight · High Precision Time Domain Reflectometry",
                url: "https://www.keysight.com/us/en/assets/7018-01179/application-notes-archived/5988-9826.pdf",
                note: "TDR, 불연속, 측정 시스템 상승시간과 오차",
              },
            ],
          },
          {
            type: "sources",
            title: "PCB·리턴 경로·무결성",
            items: [
              {
                label: "Texas Instruments · Practical PCB Design Rules",
                url: "https://www.ti.com/lit/an/scaa082a/scaa082a.pdf",
                note: "연속 기준면, 슬롯 횡단, 루프 면적과 EMI",
              },
              {
                label: "Texas Instruments · PCB Trace as a Wave Guide",
                url: "https://www.ti.com/video/6307562268112",
                note: "리턴 전류와 레이어 전환",
              },
              {
                label: "Texas Instruments · High-Speed Layout Guidelines",
                url: "https://www.ti.com/lit/pdf/spraav0",
                note: "토폴로지, 임피던스와 크로스토크",
              },
            ],
          },
          {
            type: "sources",
            title: "전원·디커플링·제조 품질",
            items: [
              {
                label: "Analog Devices · Grounding and Decoupling Part 3",
                url: "https://www.analog.com/en/resources/analog-dialogue/studentzone/studentzone-may-2017.html",
                note: "실제 커패시터 ESR·ESL와 자기공진",
              },
              {
                label: "Analog Devices · Optimizing SMPS Hot Loops",
                url: "https://www.analog.com/en/resources/analog-dialogue/raqs/raq-issue-207.html",
                note: "hot loop 기생 성분, 링잉과 EMI",
              },
              {
                label: "NASA · GSFC-STD-8001",
                url: "https://standards.nasa.gov/standard/GSFC/GSFC-STD-8001",
                note: "고신뢰 PCB 품질보증 요구와 권고",
              },
            ],
          },
          {
            type: "sources",
            title: "ESD 보호·열·부품 편차",
            items: [
              {
                label: "Texas Instruments · ESD Protection Layout Guide",
                url: "https://www.ti.com/lit/an/slva680a/slva680a.pdf",
                note: "TVS 주변 기생 인덕턴스, 커넥터 근접 배치와 낮은 임피던스 접지 경로",
              },
              {
                label: "Analog Devices · Absolute Maximum Ratings and Thermal Resistances",
                url: "https://www.analog.com/en/resources/technical-articles/data-sheet-intricacies-absolute-maximum-ratings-and-thermal-resistances.html",
                note: "θJA의 시험 조건과 실제 시스템 열 예측에서의 한계",
              },
              {
                label: "Analog Devices · Capacity Versus Bias Voltage on MLCCs",
                url: "https://www.analog.com/en/resources/technical-articles/how-to-measure-capacity-versus-bias-voltage-on-mlccs.html",
                note: "Class II MLCC의 DC bias에 따른 유효 용량 변화",
              },
            ],
          },
          {
            type: "callout",
            tone: "insight",
            label: "다음 학습",
            title: "회로 시뮬레이션 → TDR/VNA → EMC 측정을 순서대로 연결해보세요.",
            text:
              "SPICE로 시간응답과 소자 공차를, field solver와 IBIS로 interconnect를, 실측으로 모델과 현실의 차이를 확인하면 지식이 도구 사용법을 넘어 설계 판단으로 굳어집니다.",
          },
        ],
      },
    ],
  },
];
