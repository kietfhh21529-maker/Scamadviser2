import { Router } from "express";
import { GoogleGenAI } from "@google/genai";
import { AnalyzeMessageBody } from "@workspace/api-zod";

const router = Router();

const SCAM_PROMPT = `Bạn là một chuyên gia phân tích lừa đảo tại Việt Nam. Nhiệm vụ của bạn là phân tích tin nhắn và xác định xem đó có phải là tin nhắn lừa đảo không.

Hãy phân tích kỹ lưỡng tin nhắn được cung cấp và trả về kết quả dưới dạng JSON hợp lệ (không có markdown, không có giải thích thêm).

Cấu trúc JSON phải tuân theo đúng định dạng sau:

{
  "risk_percentage": <số nguyên từ 0 đến 100>,
  "risk_level": "<một trong: Thấp | Trung bình | Cao | Rất cao>",
  "summary": "<tóm tắt ngắn gọn bằng tiếng Việt, 1-2 câu>",
  "reasons": [
    "<lý do 1>",
    "<lý do 2>",
    "<lý do 3>"
  ],
  "evidence": [
    "<bằng chứng cụ thể từ tin nhắn 1>",
    "<bằng chứng cụ thể từ tin nhắn 2>"
  ],
  "recommended_actions": [
    "<hành động khuyến nghị 1>",
    "<hành động khuyến nghị 2>",
    "<hành động khuyến nghị 3>"
  ]
}

Hướng dẫn đánh giá mức độ rủi ro:
- 0-25%: Thấp - Tin nhắn bình thường, không có dấu hiệu lừa đảo
- 26-50%: Trung bình - Có một số dấu hiệu đáng ngờ, cần cẩn thận
- 51-75%: Cao - Nhiều dấu hiệu lừa đảo rõ ràng, rất có thể là lừa đảo
- 76-100%: Rất cao - Gần chắc chắn là lừa đảo, tuyệt đối không làm theo

Các dấu hiệu lừa đảo phổ biến tại Việt Nam:
- Yêu cầu chuyển tiền gấp hoặc mua thẻ cào
- Giả mạo ngân hàng, cơ quan nhà nước, công an
- Thông báo trúng thưởng, nhận quà, hoàn tiền bất thường
- Yêu cầu cung cấp OTP, mật khẩu, số tài khoản
- Đường link lạ, rút gọn, không phải domain chính thức
- Tạo áp lực thời gian "làm ngay bây giờ", "hết hạn hôm nay"
- Lời hứa lợi nhuận cao bất thường khi đầu tư
- Yêu cầu giữ bí mật, không nói với người thân
- Ngữ pháp sai, lỗi chính tả bất thường
- Số điện thoại lạ, không rõ nguồn gốc`;

function getAiClient() {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }
  return new GoogleGenAI({ apiKey });
}

router.post("/analyze", async (req, res) => {
  const parsed = AnalyzeMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Vui lòng nhập tin nhắn cần phân tích." });
    return;
  }

  const { message } = parsed.data;

  try {
    const ai = getAiClient();
    const fullPrompt = `${SCAM_PROMPT}\n\nTin nhắn cần phân tích:\n${message}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: fullPrompt,
      config: { maxOutputTokens: 8192 },
    });

    let raw = response.text ?? "";

    // Strip markdown code fences if Gemini wraps JSON in ```json ... ```
    const trimmed = raw.trim();
    if (trimmed.startsWith("```")) {
      raw = trimmed
        .split("\n")
        .filter((line) => !line.trim().startsWith("```"))
        .join("\n")
        .trim();
    }

    const result = JSON.parse(raw);
    res.json(result);
  } catch (err: unknown) {
    req.log.error({ err }, "Failed to analyze message");
    if (err instanceof SyntaxError) {
      res.status(500).json({ error: "Không thể phân tích phản hồi từ AI. Vui lòng thử lại." });
    } else {
      const msg = err instanceof Error ? err.message : "Unknown error";
      res.status(500).json({ error: `Lỗi hệ thống: ${msg}` });
    }
  }
});

export default router;
