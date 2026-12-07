# QMS Lite + 커넥터 공정 3D (GitHub Pages용)

- `index.html` : QMS Lite (불량·SPC/Cpk·수입·출하검사 AQL·클레임 8D·4M 변경점·IATF 심사 체크)
- `3d/index.html` : 커넥터 공정 3D (BM28 핸드셋 / GT50 자동차)

두 파일은 상대경로로 서로 연결됩니다. 폴더 구조를 그대로 올리면 됩니다.
3D 페이지의 품질툴 버튼은 `../index.html#cpk-bm28` 처럼 QMS Lite의 해당 화면을 엽니다.

## 데이터
- "실제 데이터"는 이 브라우저(localStorage)에 저장됩니다. 서버·로그인 없음.
- 다른 기기로 옮길 때: 설정·데이터 → 전체 백업(JSON) → 다른 기기에서 "백업 불러오기".
- 3D에서 넘어온 화면(#cpk-bm28 등)은 예시 시뮬레이션 데이터이며 저장되지 않습니다.

## 오프라인
- three.js r128은 `3d/three.min.js`로 같이 들어 있어요(없으면 cdnjs에서 받음). Google Fonts만 외부이고, 없으면 기본 글꼴로 보여요.
- 인터넷 없이 시연: zip을 노트북에 풀고 `3d/index.html`을 더블클릭. 3D↔QMS 버튼이 파일 경로로도 연결돼요.
