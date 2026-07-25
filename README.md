# PCB HW Study Guide

회로이론의 가장 기초적인 정의부터 전자기장, PCB 구조, SI/PI, EMC, 오실로스코프와 보드 검증까지 연결해서 공부하는 한국어 웹 가이드입니다.

## 로컬에서 보기

별도 빌드 과정이나 외부 패키지가 필요하지 않습니다.

```powershell
python -m http.server 4173
```

브라우저에서 `http://localhost:4173`을 엽니다. 자동 테스트는 Node.js가 설치된 환경에서 실행할 수 있습니다.

```powershell
npm test
```

## GitHub Pages 배포

저장소의 **Settings → Pages → Build and deployment**에서 Source를 **GitHub Actions**로 선택합니다. `main` 또는 `master` 브랜치에 push하면 포함된 Pages workflow가 정적 파일을 그대로 배포합니다.

이 사이트는 모든 리소스를 프로젝트 상대 경로로 참조하므로 `username.github.io/repository-name/` 형태의 프로젝트 Pages에서도 동작합니다.

## 콘텐츠 구성

- 학습 지도와 단위 감각
- 회로이론과 과도응답
- 전자기장과 리턴 경로
- PCB 구조·배치·배선·DFM/DFT
- 신호 무결성(SI)과 전원 무결성(PI)
- EMC와 pre-compliance
- 오실로스코프·프로빙·측정 안전
- 보드 bring-up, ESD/EOS, 열·디레이팅, 가설 기반 디버깅
- 공식 치트시트, 용어집, 공식 참고자료

학습 완료 상태와 테마는 현재 브라우저의 로컬 저장소에만 보관됩니다.
