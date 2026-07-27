import {
  checkpointBlock,
  conceptLesson,
  failureBlock,
  formulaBlock,
  measurementBlock,
  narrative,
  part,
  pcbBlock,
} from "./helpers.js";

const TEK_SCOPE_EVALUATION = {
  title: "Tektronix — Evaluating Oscilloscope Bandwidth, Sample Rate, and Key Specifications",
  url: "https://www.tek.com/en/documents/primer/evaluating-oscilloscopes",
  kind: "instrument-vendor-primer",
};
const TEK_PROBES = {
  title: "Tektronix — ABCs of Probes Primer",
  url: "https://www.tek.com/en/documents/whitepaper/abcs-probes-primer",
  kind: "instrument-vendor-primer",
};
const TEK_FLOATING = {
  title: "Tektronix — Floating Oscilloscope Measurements and Operator Protection",
  url: "https://www.tek.com/en/documents/technical-brief/floating-oscilloscope-measurements-and-operator-protection",
  kind: "instrument-vendor-technical-brief",
};
const RS_SCOPE_FUNDAMENTALS = {
  title: "Rohde & Schwarz — Oscilloscope Fundamentals Primer",
  url: "https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/dl_common_library/dl_brochures_and_datasheets/pdf_1/Oscilloscope-Fundamentals_bro_en_3608-2720-62_v0200.pdf",
  kind: "instrument-vendor-primer",
};
const NI_DIGITIZER = {
  title: "NI — Using a Digitizer for Time-Domain Measurements",
  url: "https://www.ni.com/en/shop/electronic-test-instrumentation/oscilloscopes/using-a-digitizer-for-time-domain-measurements.html",
  kind: "instrument-vendor-measurement-guide",
};
const KEYSIGHT_POWER_NOISE = {
  title: "Keysight — Tips and Techniques for Making Power Supply Noise Measurements with an Oscilloscope",
  url: "https://www.keysight.com/us/en/assets/7018-01603/application-notes/5989-6755.pdf",
  kind: "instrument-vendor-application-note",
};
const KEYSIGHT_ISOLATED = {
  title: "Keysight — Floating Measurement with Isolated Channel Oscilloscope",
  url: "https://www.keysight.com/zz/en/assets/7018-03309/application-notes/5990-9777.pdf",
  kind: "instrument-vendor-application-note",
};

function withProbeLoopLab(inputLesson) {
  return {
    ...inputLesson,
    blocks: inputLesson.blocks.map((contentBlock) => (
      contentBlock.type === "principle"
        ? {
            ...contentBlock,
            segments: [
              ...(contentBlock.segments ?? []),
              {
                kind: "lab",
                id: "probe-loop-3d",
                title: "프로브 접지 루프와 유도 오차",
              },
            ],
          }
        : contentBlock
    )),
  };
}

const lessons = [
  conceptLesson({
    id: "scope-chain",
    title: "오실로스코프 측정 사슬",
    summary: "DUT에서 화면까지의 부하·전달함수·동적 범위·노이즈를 하나의 계측 시스템으로 본다.",
    duration: 42,
    tags: ["오실로스코프", "측정사슬", "프로브"],
    diagram: "assets/diagrams/scope-probe.svg",
    learningObjectives: [
      "DUT부터 probe/accessory, front end, ADC, DSP/display까지 전체 signal chain을 그린다.",
      "probe loading, input range, offset과 bandwidth가 DUT·측정값을 동시에 바꾸는 과정을 설명한다.",
      "vertical resolution, ENOB, noise와 clipping 사이의 dynamic-range tradeoff를 판단한다.",
      "probe compensation, channel calibration과 setup 기록으로 재현성을 확보한다.",
    ],
    sources: [TEK_SCOPE_EVALUATION, TEK_PROBES, RS_SCOPE_FUNDAMENTALS],
    safety: [
      "프로브를 연결하거나 attenuation·termination을 바꿀 때 DUT 전원을 통제하고 입력·프로브의 최대 전압, 과도, CAT와 접지 정격을 먼저 확인한다.",
    ],
    question: narrative(
      "화면의 파형을 DUT 노드의 실제 전압이라고 바로 부를 수 없는 이유는 무엇일까?",
      "측정기는 신호를 관찰하는 동시에 node를 부하하고, 여러 analog/digital stage의 전달함수와 noise를 적용하기 때문이다.",
    ),
    answer: narrative(
      "측정 사슬은 DUT source impedance, probe tip·ground/accessory, cable, attenuator와 front end, ADC, acquisition/DSP와 display·measurement algorithm으로 이어진다.",
      "정확도는 amplitude error뿐 아니라 phase, time skew, loading, noise, offset range, clipping과 calibration 상태를 포함한다.",
    ),
    intuition: narrative(
      "카메라 사진은 장면 자체가 아니라 렌즈·노출·sensor·compression과 보정 algorithm의 결과다. 넓은 장면을 담으려다 작은 밝기 차이를 잃을 수도 있다.",
      "고임피던스 probe도 DC resistance만 큰 것이 아니다. 입력 capacitance와 ground inductance는 fast edge에서 DUT impedance와 나란히 놓인다.",
    ),
    principle: narrative(
      "DUT→프로브/accessory→front end/감쇠기→ADC→DSP/표시의 각 단계가 bandwidth, delay와 gain을 바꾼다. probe loading은 DUT를 부하하고 dynamic range를 줄이며 probe·front-end noise와 함께 관측 한계를 정한다.",
      "vertical scale을 너무 넓히면 signal이 ADC code 일부만 사용하고 너무 좁히면 transient가 clip된다. bandwidth limit은 broadband noise를 낮추지만 signal edge도 필터링하므로 목적과 함께 기록한다.",
    ),
    formula: formulaBlock({
      body: "linear 범위의 1차 모델은 X_meas(f)=H_probe(f)H_frontend(f)X_DUT(f)+N(f)이며 source impedance와 probe input의 divider도 H_probe에 포함한다.",
      expression: "X_meas=H_probe·H_frontend·X_DUT+N",
      label: "오실로스코프 측정 사슬의 전달 모델",
      conditions: [
        "probe·front end가 정격 내 linear time-invariant로 동작하고 clipping, slew limit, overload recovery와 protection conduction이 없을 때의 모델이다.",
        "H_probe는 probe R/C, ground/accessory L, DUT source impedance와 compensation을 포함한다. 명목 attenuation만 곱해서는 phase·loading을 복원할 수 없다.",
        "N은 instrument·probe·environment noise와 quantization을 포함한다. coherent spur와 systematic gain/offset error는 단순 random-noise subtraction으로 제거되지 않는다.",
      ],
      notes: [
        "측정값과 실제값의 단위는 V 또는 A 등 probe quantity에 맞고 H는 ratio다. calibration uncertainty와 loading model validity를 별도로 둔다.",
        "10× passive probe는 대개 1×보다 input capacitance가 작고 bandwidth가 넓지만 작은 신호 SNR과 instrument range에는 tradeoff가 있다.",
      ],
    }),
    pcb: pcbBlock(
      "좋은 test access는 신호 pad 하나가 아니라 signal-return pair와 예상 probe를 함께 설계한다.",
      [
        "fast node 옆에 ground spring 접점 또는 coax/SMP launch를 두어 loop area와 접촉 variation을 줄인다.",
        "power rail은 low-inductance tip-and-barrel 또는 solder-in coax를 위한 signal/ground pad를 가깝게 둔다.",
        "differential pair는 probe tip spacing과 input capacitance balance를 고려하고 큰 stub가 되지 않는 access 구조를 쓴다.",
        "test point의 reference plane, expected voltage/rise time와 allowed loading을 schematic·bring-up sheet에 기록한다.",
      ],
    ),
    measure: measurementBlock(
      "known source와 DUT를 차례로 측정해 chain별 기여를 확인하면 화면 숫자의 provenance를 남길 수 있다.",
      {
        connection: "연결: probe compensation source 또는 calibrated generator로 probe/accessory를 확인한 뒤 DUT signal과 가장 가까운 return에 연결한다.",
        settings: "설정: probe factor, coupling, input 1 MΩ/50 Ω, vertical range·offset, bandwidth limit, sample mode와 channel deskew를 명시한다.",
        observation: "관찰: clipping·overload recovery, noise floor, baseline offset, edge response와 repeated-event variation을 raw waveform과 함께 저장한다.",
        uncertainty: "오차: probe loading, gain/offset accuracy, timebase·channel skew, ADC noise/ENOB, algorithm gating와 calibration age를 uncertainty budget에 넣는다.",
      },
    ),
    failure: failureBlock(
      "auto scale과 자동 측정값만 저장하면 rare event, clipping, wrong reference와 setup-dependent processing을 놓친다.",
      [
        "10 MΩ label만 보고 probe capacitance와 ground inductance를 무시한다.",
        "vertical range를 넓게 둔 채 작은 ripple을 확대 표시하고 실제 ADC dynamic range가 충분하다고 생각한다.",
        "20 MHz bandwidth limit 결과를 full-bandwidth transient와 같은 신호로 해석한다.",
        "calibration·probe compensation·termination과 raw waveform 없이 화면 screenshot만 증거로 남긴다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "화면까지의 모든 변환을 추적한다.",
      {
        concept: "DUT source impedance부터 display algorithm까지 여섯 단계와 각 단계가 만드는 loading/noise/error를 하나씩 설명하라.",
        calculation: "1 kΩ source에 10 MΩ∥10 pF probe를 연결할 때 DC divider와 100 MHz에서 capacitive reactance 규모를 계산하라.",
        judgment: "5 mV ripple을 측정할 때 1 V/div와 10 mV/div 중 clipping risk·noise·offset을 고려한 setting 선택 절차를 제시하라.",
      },
    ),
  }),
  conceptLesson({
    id: "bandwidth-sampling",
    title: "대역폭·샘플링·메모리 깊이",
    summary: "analog −3 dB bandwidth, sample rate, ENOB와 record length의 서로 다른 역할을 구분한다.",
    duration: 46,
    tags: ["대역폭", "샘플링", "메모리", "ENOB"],
    learningObjectives: [
      "−3 dB analog bandwidth와 sample rate가 각각 담당하는 왜곡을 구분한다.",
      "Gaussian-like 독립 응답에서만 combined bandwidth/rise-time 제곱합 근사를 적용한다.",
      "Nyquist의 band-limit 조건과 waveform fidelity에 2× sampling이 충분하지 않은 이유를 설명한다.",
      "memory depth, time span, interpolation과 ENOB를 측정 목적에 맞춰 절충한다.",
    ],
    sources: [TEK_SCOPE_EVALUATION, RS_SCOPE_FUNDAMENTALS, NI_DIGITIZER],
    safety: [
      "timebase나 input range를 바꾸기 전에 probe·입력 정격과 DUT 최대 과도를 확인한다. 화면에 보이지 않는 high-frequency 성분도 입력 보호소자에는 실제 stress가 될 수 있다.",
    ],
    question: narrative(
      "5 GS/s라고 표시된 스코프가 1 GHz edge를 항상 정확히 재현하지 못하는 이유는 무엇일까?",
      "sample 전에 analog path가 주파수 성분을 통과시켜야 하고, acquisition mode·memory·ENOB와 signal-to-noise가 충분해야 하기 때문이다.",
    ),
    answer: narrative(
      "analog bandwidth는 보통 sine amplitude가 low-frequency 대비 −3 dB 되는 지점이고, sample rate는 연속 waveform을 시간 sample로 바꾸는 속도다. 둘은 교환 가능한 하나의 spec이 아니다.",
      "memory depth N은 f_s를 유지할 record time T=N/f_s를 정한다. 긴 관측창에서 instrument가 sample rate를 낮추거나 decimation/segmented acquisition을 쓰는지 확인해야 한다.",
    ),
    intuition: narrative(
      "사진을 자주 찍어도 렌즈가 흐리면 detail이 없고, 좋은 렌즈라도 저장공간이 작으면 긴 사건을 기록할 수 없다.",
      "두 점만으로 sine의 존재를 판별할 수 있다는 Nyquist 조건은 edge 모양·peak·timing을 정밀하게 그릴 충분조건이 아니다.",
    ),
    principle: narrative(
      "band-limited signal을 f_s>2f_max로 sample하면 이상적 reconstruction이 가능하다는 Nyquist theorem은 anti-alias band-limit와 infinite-precision sample을 가정한다. 2×를 조금 넘는 sample rate만으로 waveform fidelity, peak와 timing accuracy를 보장하지 않는다.",
      "interpolation은 sample 사이를 표시하는 방법이지 잃은 analog information을 만들지 않는다. ENOB는 noise·distortion을 포함한 effective vertical performance이며 nominal ADC bits와 frequency·range·sample mode에 따라 다르다.",
    ),
    formula: formulaBlock({
      body: "단일극·가우시안형 10–90% 상승시간 응답에서 t_r≈0.35/BW이고 독립한 유사 응답은 t_r,meas²≈t_r,DUT²+t_r,probe²+t_r,scope²로 근사한다. record time은 T=N/f_s다.",
      expression: "t_r≈0.35/BW,  t_r,meas²≈Σt_r,i²,  T=N/f_s",
      label: "조건부 rise-time 합성과 record length 관계",
      conditions: [
        "0.35와 root-sum-square는 monotonic single-pole 또는 Gaussian-like 10–90% 응답이 독립적으로 cascade될 때의 근사다. brick-wall, ringing, flat-response 다중극과 slew limit에는 계수가 다르다.",
        "Nyquist는 입력이 f_s/2 아래로 실제 band-limited되고 sampling clock·amplitude가 충분히 정확하며 reconstruction filter를 적용한다는 조건이다.",
        "sample rate, analog bandwidth와 memory는 instrument channel 수·time span·mode에 따라 함께 변할 수 있으므로 front-panel 최대 숫자 대신 현재 acquisition 값을 사용한다.",
      ],
      notes: [
        "BW와 f_s 단위 Hz, t_r·T 단위 s, N은 samples다. bandwidth의 -3 dB는 amplitude 0.707배이며 모든 harmonic이 그 지점에서 사라진다는 뜻이 아니다.",
        "waveform fidelity에는 관심 bandwidth에 여러 sample/주기, sufficient ENOB·SNR과 calibrated timebase가 필요하며 요구량은 edge/overshoot/timing 목적에 따라 정한다.",
      ],
    }),
    pcb: pcbBlock(
      "빠른 glitch와 느린 boot droop가 함께 있는 문제는 bandwidth·sample rate·record length를 동시에 설계해야 한다.",
      [
        "driver rise time과 expected ringing으로 analog bandwidth를 정하고 probe bandwidth를 chain에 포함한다.",
        "rare glitch duration과 total observation time으로 필요한 samples를 계산하고 segmented memory·trigger option을 검토한다.",
        "rail ripple은 full bandwidth와 application bandwidth limit 결과를 모두 저장해 switching edge와 functional noise를 구분한다.",
        "test-point access의 capacitance·inductance가 instrument bandwidth보다 먼저 DUT edge를 바꿀 수 있으므로 layout에서 관리한다.",
      ],
    ),
    measure: measurementBlock(
      "같은 known edge를 bandwidth·sample rate·record length별로 비교하면 instrument-induced 변화가 드러난다.",
      {
        connection: "연결: calibrated fast-edge source 또는 반복 가능한 DUT point에 rated probe를 짧은 return으로 연결한다.",
        settings: "설정: analog bandwidth limit, sample rate, memory depth, interpolation/acquisition mode와 vertical range를 수동 고정해 한 번에 하나씩 바꾼다.",
        observation: "관찰: measured rise time, peak/overshoot, sample dots, noise와 current acquisition f_s/N/T를 저장하고 2× 근처와 higher oversampling을 비교한다.",
        uncertainty: "오차: source rise time, probe/scope response-shape assumption, timebase jitter, ENOB, interpolation와 automatic sample-rate changes를 기록한다.",
      },
    ),
    failure: failureBlock(
      "front-panel 최대 sample rate 하나로 usable bandwidth·resolution·긴 record 성능을 결론내리면 acquisition 조건을 숨긴다.",
      [
        "Nyquist의 f_s>2f_max를 band-limit 확인 없이 적용하고 2배를 넘으면 waveform fidelity가 충분하다고 단정한다.",
        "-3 dB bandwidth를 모든 주파수가 정확히 통과하는 hard cutoff로 본다.",
        "Gaussian-like 조건 없이 t_r 제곱합으로 ringing 또는 flat-response scope를 정확히 de-embed한다.",
        "time span을 늘린 뒤 실제 sample rate가 낮아졌는데 interpolation된 smooth trace를 원 신호로 믿는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "세 사양을 하나의 관측 계획으로 묶는다.",
      {
        concept: "analog bandwidth, sample rate, memory depth와 ENOB가 각각 어떤 오류를 제한하는지 설명하라.",
        calculation: "500 MS/s로 20 ms를 연속 기록하는 데 필요한 N과, 200 MHz single-pole scope의 1차 rise time을 계산하라.",
        judgment: "5 ns glitch를 10 ms 안에서 잡을 때 full-rate continuous, segmented memory와 peak-detect 중 어떤 조합이 증거를 가장 잘 보존하는지 판단하라.",
      },
    ),
  }),
  withProbeLoopLab(conceptLesson({
    id: "probe-grounding",
    title: "프로브 접지와 안전",
    summary: "probe R/C/L loading, ground-loop resonance와 earth-referenced·floating 측정의 안전 한계를 이해한다.",
    duration: 52,
    tags: ["프로빙", "보호접지", "차동측정", "안전"],
    lab: "probe-loading",
    learningObjectives: [
      "probe input R/C와 ground lead L가 DUT loading·resonance를 만드는 과정을 계산한다.",
      "spring ground와 50 Ω coax termination을 bandwidth·source 조건에 맞게 선택한다.",
      "bench scope ground clip의 protective-earth 경로와 단락 위험을 사전에 그린다.",
      "floating/high-side 측정에서 differential/isolated probe의 CMRR·common/differential rating을 검증한다.",
    ],
    sources: [TEK_PROBES, TEK_FLOATING, KEYSIGHT_ISOLATED],
    safety: [
      "보호접지형 스코프의 protective earth를 절대 해제하거나 스코프를 임의로 띄우지 않는다. ground clip은 earth-referenced DUT GND에만 연결한다.",
      "부유(floating)·고측(high-side) 측정은 차동 또는 절연 프로브/채널을 사용하고 해당 CAT, 각 입력의 common-mode, differential, working voltage와 transient 정격을 모두 확인한다.",
    ],
    question: narrative(
      "긴 악어클립 ground로 측정했을 때만 ringing이 커지는 이유는 무엇일까?",
      "ground lead가 큰 loop와 inductance를 만들고 probe capacitance와 공진해 실제 회로에 없던 voltage를 더하기 때문이다.",
    ),
    answer: narrative(
      "probe는 R_input∥C_input과 tip/ground connection inductance를 DUT에 추가한다. fast node에서는 DC 10 MΩ보다 C와 ground L이 먼저 loading과 resonance를 정한다.",
      "protective-earth bench scope의 channel ground는 대지에 연결되어 있다. ground clip을 high-side node에 대면 node를 earth로 단락할 수 있다.",
    ),
    intuition: narrative(
      "큰 고리의 금속 wire는 변화하는 magnetic flux를 받는 loop antenna다. spring ground는 면적과 L을 동시에 줄인다.",
      "두 입력을 빼는 differential probe도 무한 CMRR·절연을 갖지 않는다. common-mode frequency가 높아지면 mismatch 때문에 rejection이 감소한다.",
    ),
    principle: narrative(
      "probe C가 DUT source impedance와 low-pass를 만들고 long ground lead L은 C와 resonance한다. 50 Ω coax는 matched source/termination에서 넓은 bandwidth를 주지만 DUT가 50 Ω load를 구동할 수 있는지 확인해야 한다.",
      "differential probe CMRR은 주파수가 증가할수록 대개 악화된다. 각 input-to-earth common-mode rating, input-to-input differential rating, working voltage, transient/CAT와 isolation boundary를 별도로 확인한다.",
    ),
    formula: formulaBlock({
      body: "probe input은 Z_in≈R_in∥1/(jωC_in), ground resonance는 f_0≈1/(2π√(L_groundC_in)), induced error는 v_loop=−dΦ/dt로 1차 추정한다.",
      expression: "Z_in≈R_in∥1/(jωC_in),  f_0≈1/(2π√(L_groundC_in)),  v_loop=−dΦ/dt",
      label: "프로브 loading·ground-loop 공진",
      conditions: [
        "single lumped L_ground·C_in은 첫 resonance의 근사이며 lead와 probe는 high frequency에서 distributed antenna·transmission line으로 동작한다.",
        "50 Ω termination은 source/cable이 50 Ω 환경으로 설계되고 voltage amplitude·power·DC offset이 input rating 내일 때 사용한다.",
        "CMRR은 common-mode amplitude·frequency, source impedance balance와 probe deskew에 의존한다. datasheet의 low-frequency 최대값을 switching edge에 적용하지 않는다.",
      ],
      notes: [
        "L 단위 H, C F, f0 Hz, Φ Wb, v V다. loop orientation을 바꾸어 ringing polarity가 바뀌면 induced pickup 증거가 된다.",
        "differential probe가 있다는 사실만으로 galvanic isolation을 뜻하지 않는다. instrument topology와 모든 voltage category를 manual에서 확인한다.",
      ],
    }),
    pcb: pcbBlock(
      "안전하고 정확한 probing을 위해 signal-return pair와 probe form factor를 PCB에 포함한다.",
      [
        "fast single-ended test pad 옆에 ground spring land를 두고 long flying ground가 필요 없게 한다.",
        "power noise는 tip-and-barrel, solder-in coax 또는 bandwidth가 정의된 embedded connector를 쓴다.",
        "50 Ω observation point는 series isolation/attenuator와 connector stub가 기능에 주는 영향을 simulation한다.",
        "high-side·mains domain은 creepage/clearance와 rated isolated access를 두고 low-voltage debug header와 물리적으로 분리한다.",
      ],
    ),
    measure: measurementBlock(
      "동일 node를 connection 방식만 바꾸어 측정하면 DUT ringing과 probe-loop pickup을 분리할 수 있다.",
      {
        connection: "연결: earth-referenced DUT ground에만 scope ground clip을 연결하고 long lead/spring ground 또는 rated differential probe를 전원 차단 상태에서 교체한다.",
        settings: "설정: probe attenuation·bandwidth, 1 MΩ/50 Ω input, common/differential voltage range와 CAT/working-voltage rating을 예상 steady/transient보다 높게 확인한다.",
        observation: "관찰: ground length·loop orientation에 따른 ringing frequency/amplitude, probe swap, high-side common-mode edge와 CMRR degradation을 기록한다.",
        uncertainty: "오차: contact inductance, probe C variation, channel deskew/gain mismatch, common-mode overdrive recovery와 operator placement repeatability를 포함한다.",
      },
    ),
    failure: failureBlock(
      "보호접지를 제거하거나 ground clip을 비접지 high-side에 연결해 ‘floating measurement’를 만들면 감전·단락·장비 손상을 일으킨다.",
      [
        "protective earth를 절대 해제하지 말아야 한다는 원칙을 우회해 isolation transformer로 일반 bench scope 전체를 띄운다.",
        "ground clip을 earth-referenced DUT ground가 아닌 switching node에 연결한다.",
        "부유·고측 측정에 정격 차동/절연 probe 없이 두 grounded channel의 A−B만 사용한다.",
        "차동 probe의 DC common-mode rating만 보고 frequency별 CMRR, differential voltage, CAT와 working voltage를 확인하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "측정 전에 earth와 current path부터 그린다.",
      {
        concept: "protective-earth scope ground clip을 high-side node에 연결할 때 생기는 fault current path를 설명하라.",
        calculation: "L_ground=100 nH, C_in=12 pF의 1차 f0와 100 MHz에서 C reactance를 계산하라.",
        judgment: "400 V switching node를 측정할 probe를 고를 때 common-mode, differential, CAT, working voltage, transient와 CMRR 조건을 어떤 순서로 확인할지 적어라.",
      },
    ),
  })),
  conceptLesson({
    id: "sampling-fft",
    title: "트리거·에일리어싱·FFT",
    summary: "trigger, record와 window가 time event를 spectrum bin으로 바꾸는 과정과 한계를 익힌다.",
    duration: 48,
    tags: ["트리거", "FFT", "에일리어싱", "window"],
    lab: "aliasing",
    learningObjectives: [
      "trigger mode·holdoff·pretrigger로 rare 또는 burst event를 안정적으로 포착한다.",
      "sample rate/timebase 변경으로 alias를 판별하고 anti-alias 조건을 확인한다.",
      "Δf=f_s/N=1/T와 coherent/noncoherent sampling의 leakage를 계산한다.",
      "window의 main-lobe·scalloping·ENBW tradeoff와 scope FFT의 compliance 한계를 설명한다.",
    ],
    sources: [RS_SCOPE_FUNDAMENTALS, NI_DIGITIZER, TEK_SCOPE_EVALUATION],
    safety: [
      "trigger source와 probe를 바꾸거나 external trigger를 연결할 때 모든 connector의 ground·maximum input을 확인하고 DUT 전원을 통제한다.",
    ],
    question: narrative(
      "화면에 실제보다 낮고 안정된 주파수가 보이거나 FFT 피크가 여러 bin으로 퍼지는 이유는 무엇일까?",
      "sampling alias와 유한 record의 비정수 주기 truncation이 서로 다른 관측 함정을 만들기 때문이다.",
    ),
    answer: narrative(
      "trigger는 event를 record 안에 배치하고 holdoff는 반복 구조에서 원하는 event만 선택한다. sample된 record는 window와 DFT를 거쳐 discrete frequency bins가 된다.",
      "sample rate 또는 timebase를 바꿀 때 apparent frequency가 움직이면 alias 가능성이 크다. 실제 clock가 band-limit되지 않았다면 Nyquist 대역 안의 smooth trace도 진실을 보장하지 않는다.",
    ),
    intuition: narrative(
      "영화의 바퀴가 뒤로 도는 것은 관측 간격과 실제 회전이 다른 조합으로 같은 frame sequence를 만들기 때문이다.",
      "유한 구간을 반복한다고 FFT가 가정할 때 양 끝이 맞지 않으면 경계 jump가 생겨 energy가 주변 bin으로 샌다.",
    ),
    principle: narrative(
      "coherent sampling은 record에 정수 주기가 들어가 endpoint discontinuity를 피하며 bin spacing은 Δf=f_s/N=1/T다. noncoherent tone은 leakage를 만들고 window는 side-lobe를 낮추는 대신 main-lobe width와 equivalent noise bandwidth를 넓힌다.",
      "scope FFT는 debug에 유용하지만 detector, RBW filter shape, dynamic range, overload, antenna/LISN calibration과 표준 setup을 자동으로 만족하지 않으므로 compliant spectrum measurement가 아니다.",
    ),
    formula: formulaBlock({
      body: "N samples, sample rate f_s, record duration T=N/f_s이면 bin spacing은 Δf=f_s/N=1/T이고 input tone은 f_alias=min_{k∈ℤ}|f_in−k f_s|로 [0, f_s/2]에 접힌다.",
      expression: "Δf=f_s/N=1/T,  f_alias=min_{k∈ℤ}|f_in−k f_s|",
      label: "FFT bin spacing과 alias 관계",
      conditions: [
        "Δf는 bin center spacing이지 window의 실제 resolution bandwidth와 같지 않다. resolution은 window main lobe, ENBW와 SNR에 의존한다.",
        "k는 모든 정수 가운데 |f_in−k f_s|가 최소가 되도록 고른다. folded result는 inclusive Nyquist band [0, f_s/2]에 있고 DC와 Nyquist는 경계이며 interior real-signal tone은 음의 주파수 mirror와 짝을 이룬다.",
        "alias 식은 ideal uniform sampling의 frequency mapping이다. analog anti-alias response, aperture jitter와 interleaving spur를 별도로 고려한다.",
        "FFT amplitude는 window coherent gain, one/two-sided scaling, impedance, unit와 acquisition mode를 보정해야 정량 비교할 수 있다.",
      ],
      notes: [
        "f_s와 frequency 단위 Hz, T s, N은 samples다. 70 MHz를 100 MS/s로 sample하면 30 MHz alias가 가능하다.",
        "timebase를 바꾸며 현재 f_s도 확인한다. sample rate가 바뀌지 않고 trace가 유지되는지, analog bandwidth limit로 사라지는지 교차 검사한다.",
      ],
    }),
    pcb: pcbBlock(
      "스위칭 rail, clock와 intermittent interface error는 event timing과 spectrum을 같은 record에서 연결해야 한다.",
      [
        "power-good/reset/communication error를 trigger source로 두고 source switch node와 victim rail을 pretrigger 포함 동시 캡처한다.",
        "clock harmonic·SMPS spur·burst repetition을 operation mode와 동기화해 unrelated ambient line과 구분한다.",
        "spread-spectrum clock와 mode hopping은 single sweep보다 spectrogram, peak history와 dwell-aware capture로 본다.",
        "test access와 channel deskew를 설계해 source/victim causality를 동일 time reference에서 비교한다.",
      ],
    ),
    measure: measurementBlock(
      "alias와 leakage를 설정 변경에 대한 불변성으로 시험하면 예쁜 FFT plot을 실제 현상으로 오인하지 않는다.",
      {
        connection: "연결: 관심 signal과 event trigger를 rated probes로 동시에 연결하고 필요하면 known reference clock를 별도 channel에 둔다.",
        settings: "설정: sample rate/timebase, N/T, trigger mode·level·holdoff, window, averaging, spectrum unit와 bandwidth limit를 명시한다.",
        observation: "관찰: sample rate를 바꾸어 alias 주파수가 이동하는지 확인하고, 시간축·window별 amplitude/scalloping과 record length별 Δf를 비교한다.",
        uncertainty: "오차: trigger jitter, timebase accuracy, window gain/ENBW, ADC noise/interleaving spur, analog alias rejection과 nonstationary event를 기록한다.",
      },
    ),
    failure: failureBlock(
      "FFT trace 하나를 설정·window·record와 분리해 해석하면 alias, leakage와 instrument spur를 DUT emission으로 오인한다.",
      [
        "sample rate/timebase를 바꿔 alias 여부를 확인하지 않는다.",
        "Δf를 window의 actual RBW와 같다고 두고 가까운 tone 분리능을 과장한다.",
        "peak amplitude를 coherent gain·scalloping·impedance 단위 보정 없이 비교한다.",
        "오실로스코프 FFT는 EMC 적합성·인증용 spectrum measurement가 아니며 formal test를 대체하지 못한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "record 설정에서 spectrum의 의미를 복원한다.",
      {
        concept: "trigger와 FFT window가 서로 다른 역할을 하는 이유와 alias 검출 절차를 설명하라.",
        calculation: "f_s=500 MS/s, N=1 Msample의 T와 Δf, 310 MHz input의 baseband alias 후보를 계산하라.",
        judgment: "narrow spur의 amplitude가 window를 바꾸자 4 dB 움직일 때 DUT 변화, scalloping과 overload를 구분할 실험을 설계하라.",
      },
    ),
  }),
  conceptLesson({
    id: "noise-uncertainty",
    title: "노이즈·평균·불확도",
    summary: "RMS·peak-to-peak 통계, bandwidth와 정확도·정밀도·분해능을 불확도 예산으로 묶는다.",
    duration: 48,
    tags: ["노이즈", "평균", "불확도", "정확도"],
    learningObjectives: [
      "RMS, standard deviation와 finite-record peak-to-peak가 서로 다른 통계량임을 설명한다.",
      "독립 비상관 random noise만 averaging에서 약 1/√N로 줄어드는 조건을 적용한다.",
      "high-resolution/filter bandwidth가 noise와 transient fidelity에 주는 tradeoff를 판단한다.",
      "accuracy, precision, resolution, repeatability와 uncertainty budget을 구분해 보고한다.",
    ],
    sources: [KEYSIGHT_POWER_NOISE, TEK_SCOPE_EVALUATION, RS_SCOPE_FUNDAMENTALS],
    safety: [
      "저전압 rail도 큰 단락전류를 낼 수 있다. probe tip이 인접 pad를 단락하지 않게 전원을 통제하고 잔류에너지·입력 정격을 확인한 뒤 연결한다.",
    ],
    question: narrative(
      "average count를 늘리면 어떤 noise는 줄지만 offset·spur·드리프트와 rare glitch가 남거나 사라지는 이유는 무엇일까?",
      "평균은 event에 정렬된 signal을 보존하고 trial마다 독립인 zero-mean random component만 상쇄하기 때문이다.",
    ),
    answer: narrative(
      "RMS/standard deviation은 energy spread를, peak-to-peak는 record length와 tail event까지 포함한 observed range를 말한다. 둘을 변환하려면 distribution과 confidence를 가정해야 한다.",
      "accuracy는 true/reference와의 closeness, precision은 반복 분산, resolution은 구별 가능한 smallest increment, uncertainty는 결과가 가질 plausible range를 정량화한다.",
    ),
    intuition: narrative(
      "영점이 틀린 저울을 여러 번 재면 흔들림은 줄어도 bias는 남는다. 간헐 충격은 평균하면 희석되어 안전한 것처럼 보일 수 있다.",
      "더 좁은 bandwidth는 들어오는 random noise power를 줄이지만 짧은 signal edge와 glitch도 같이 잘라낸다.",
    ),
    principle: narrative(
      "정확도(accuracy), 정밀도(precision), 분해능(resolution)과 불확도(uncertainty)는 서로 다른 결과 속성이다. 독립·비상관·동일 분산 random noise의 N회 average standard deviation은 1/√N로 감소하지만 correlated interference, periodic spur, drift, trigger jitter와 systematic calibration/loading error에는 이 관계를 적용하지 않는다.",
      "instrument input noise와 DUT noise를 RSS로 분리하려면 두 noise가 independent, stationary이고 같은 bandwidth/statistic으로 측정되어야 한다. 값이 비슷하거나 correlated이면 subtraction uncertainty가 매우 커진다.",
    ),
    formula: formulaBlock({
      body: "독립 zero-mean random noise의 평균 표준편차는 σ_avg=σ/√N이며, 독립 RMS 기여의 combined standard uncertainty는 u_c=√(Σu_i²)로 합성한다.",
      expression: "σ_avg=σ/√N,  u_c=√(u_1²+u_2²+⋯)",
      label: "조건부 평균 noise 감소와 불확도 합성",
      conditions: [
        "1/√N은 samples 또는 repeated acquisitions가 독립·비상관이고 stationary한 random process이며 desired waveform이 trigger에 정렬될 때 적용한다.",
        "RSS uncertainty는 각 u_i가 standard uncertainty로 변환되고 독립 또는 covariance가 무시 가능한 경우다. 상관 항이 있으면 covariance를 포함한다.",
        "noise bandwidth를 바꾸면 RMS도 바뀐다. flat white-noise에서만 RMS∝√ENBW의 단순 scaling을 쓰고 1/f noise·spur에는 PSD를 적분한다.",
      ],
      notes: [
        "σ, u 단위는 측정량과 같고 N은 무차원이다. peak-to-peak는 N과 observation time에 의존하므로 ‘6σ’ 같은 환산은 distribution·confidence를 명시한다.",
        "high-resolution mode는 averaging/boxcar/filter 구현에 따라 effective bandwidth와 time resolution을 바꾸므로 bit 증가를 free accuracy로 보지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "µV–mV rail·sense 측정은 ADC bit 수보다 signal-return geometry와 thermal/contact error가 지배할 수 있다.",
      [
        "power rail test pad는 signal/ground를 가까이 두고 probe loop·plane spreading voltage가 결과에 섞이지 않게 한다.",
        "shunt·sensor는 Kelvin sense와 quiet reference를 사용하고 high-current copper·switch node에서 thermal/field coupling을 분리한다.",
        "ADC reference와 ground는 source impedance·filter·return current를 포함해 test point를 제공한다.",
        "revision별 baseline noise, operating mode, temperature와 fixture를 저장해 production drift와 measurement drift를 구분한다.",
      ],
    ),
    measure: measurementBlock(
      "간단한 불확도 예산을 결과와 함께 두면 숫자의 마지막 digit보다 어떤 개선이 유효한지 보인다.",
      {
        connection: "연결: low-inductance power-rail probe로 DUT를 측정하고 같은 range/bandwidth에서 shorted-input 또는 quiet reference를 측정하되 unsafe direct short를 만들지 않는다.",
        settings: "설정: vertical range·offset, full/limited bandwidth, high-resolution/average count, record length와 coupling을 고정하고 raw single-shot도 보존한다.",
        observation: "관찰: mean, RMS/σ, peak-to-peak, histogram/PSD, repeatability와 rare event count를 mode·temperature별로 기록한다.",
        uncertainty: "오차: probe/scope noise, gain/offset accuracy, bandwidth, loading, calibration, temperature, connection repeatability를 표로 만들고 sensitivity·distribution에서 standard uncertainty를 합성한다.",
      },
    ),
    failure: failureBlock(
      "한 화면의 peak-to-peak나 평균된 smooth trace를 절대 noise specification으로 쓰면 record 통계와 rare event를 숨긴다.",
      [
        "correlated clock spur·drift·systematic offset도 average count의 1/√N로 줄어든다고 가정한다.",
        "accuracy, precision, resolution과 uncertainty를 같은 뜻으로 쓴다.",
        "probe/instrument noise를 DUT RMS에서 단순 산술 subtraction한다.",
        "high-resolution 또는 20 MHz filter로 glitch를 제거한 결과만 저장하고 full-bandwidth single-shot을 버린다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "통계량과 confidence를 측정조건에 묶는다.",
      {
        concept: "RMS, peak-to-peak, accuracy, precision, resolution과 uncertainty를 rail-noise 예로 각각 정의하라.",
        calculation: "uncorrelated σ=4 mV noise를 N=64 average할 때 σ_avg와, 0.5/0.3/0.2 mV 독립 uncertainty의 u_c를 계산하라.",
        judgment: "DUT 1.2 mV RMS, instrument 1.0 mV RMS일 때 RSS subtraction 결과를 보고해도 되는지 independence·stationarity·budget으로 판단하라.",
      },
    ),
  }),
];

export const part11 = part(
  11,
  "measurement",
  "오실로스코프와 계측",
  "측정기를 회로의 일부로 포함해 본다",
  lessons,
  "cyan",
);
