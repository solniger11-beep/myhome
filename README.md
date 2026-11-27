# HomeFinder Live — 100% 무료 실시간 맞춤형 아파트 탐색기

부부 직장 2곳(기본값: 광교 SK VIEW 레이크타워 / 순천향대학교 서울병원), 어린이집 등하원 시각(`07:30` / `19:30`), 예산(`14억 미만`), 3~4인 전용면적(`59㎡ 이상`) 조건을 실시간으로 조절하여 **BEST 5 지역 · BEST 20 아파트**를 탐색하고 원클릭으로 엑셀까지 다운로드할 수 있는 100% 무료 웹 애플리케이션입니다.

## 주요 기능
- **초기 시드 173개 단지 탑재**: 기존 8개 엑셀 통합 + **2026-11-27 기준 실매물 재검증** 데이터 반영
- **실시간 필터 & 가중치 슬라이더**: 예산·전용면적·세대수·남편/아내 출근시간·등하원 타임라인·5대 가중치 즉시 반영
- **무료 인터랙티브 지도 (Leaflet + OpenStreetMap)**: 부부 직장 2곳, 직선거리 중간지점 반경, 예산 여유별 컬러 마커
- **6대 부동산 사이트 원클릭 교차검증 + `Ctrl+V` 매물 자동 파서**: 네이버부동산·KB부동산·아실·호갱노노·한방·부동산플래닛 바로가기 및 복사한 매물 텍스트 자동 파싱 (`매물없음` 시 마지막 실거래가 자동 폴백)
- **원클릭 4시트 엑셀 내보내기**: 현재 조건 그대로 `BEST 5 지역 / BEST 20 아파트 / 전체 통과 목록 / 제외 내역` 동적 수식 `.xlsx` 다운로드
- **무료 공식 API 확장 지원**: 공공데이터포털 국토부 실거래가, ODsay 대중교통(일 1,000건 무료), 카카오 로컬(일 10만건 무료)

## 내 PC 로컬 실행 방법
1. 폴더 내 `start_app.bat` 더블클릭 (또는 터미널에서 `npm run dev`)
2. 브라우저에서 `http://localhost:3000` 접속

## GitHub → Vercel 무료 웹사이트 개설 (아내·모바일 공유, 카드 등록 없음)
1. [GitHub](https://github.com/new)에서 새 저장소 생성 (예: `home-finder-live`)
2. 로컬에서 연결 및 푸시:
   ```bash
   git remote add origin https://github.com/<본인아이디>/home-finder-live.git
   git push -u origin main
   ```
3. [Vercel](https://vercel.com)에 GitHub 계정으로 무료 로그인 → `Add New Project` → `home-finder-live` 선택 → `Deploy` 클릭
4. (선택) 무료 API 키가 있으면 Vercel 프로젝트 `Settings > Environment Variables`에 `MOLIT_API_KEY`, `ODSAY_API_KEY`, `KAKAO_REST_API_KEY` 등록
