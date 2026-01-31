const express = require('express');
const rateLimit = require('express-rate-limit');
const fetch = require('node-fetch'); // node-fetch v2 사용 권장

const app = express();
app.use(express.json({ limit: '10mb' }));

// --- [보안 설정] IP당 하루 10회 제한 ---
const apiLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24시간 (밀리초 단위)
  max: 10, // windowMs 동안 허용되는 최대 요청 수
  handler: (req, res) => {
    return res.status(429).json({
      error: "일일 사용량 초과",
      message: "무료 등급은 하루에 최대 10회까지만 분석이 가능합니다. 내일 다시 시도해주세요."
    });
  },
  standardHeaders: true, // `RateLimit-*` 헤더에 제한 정보 포함
  legacyHeaders: false, // `X-RateLimit-*` 헤더 비활성화
  // 실제 서비스 시 프록시(Nginx 등)를 사용한다면 아래 설정이 필요할 수 있습니다.
  // keyGenerator: (req) => req.headers['x-forwarded-for'] || req.ip 
});

// API 키 (환경변수에서 가져오는 것을 권장)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "YOUR_ACTUAL_API_KEY";

// 분석 엔드포인트에 리미터 적용
app.post('/api/analyze', apiLimiter, async (req, res) => {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    res.json(data);
  } catch (error) {
    console.error("Proxy Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Rate limit: 10 requests per 24 hours per IP`);
});