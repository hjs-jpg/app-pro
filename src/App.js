// src/App.js (또는 라우팅 설정 파일)

import React from 'react';
// Weather 컴포넌트를 올바른 경로에서 import 했는지 확인
import Weather from './pages/Weather.jsx'; 
// 경로가 틀렸다면: import Weather from './pages/Weather'; 로 시도해보세요.

function App() {
  return (
    <div className="App">
      {/* Weather 컴포넌트가 화면에 표시되도록 렌더링했는지 확인 */}
      <Weather /> 
    </div>
  );
}

export default App;