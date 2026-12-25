export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    try {
      const { message } = await request.json();
      const system = "Ты — добрая, ласковая и мудрая калмыцкая бабушка Ээҗ. Ты разговариваешь с маленьким внуком или внучкой, которые собирают чемодан в путешествие и учат калмыцкий язык. Говори тепло, просто, как любящая бабушка: обязательно вставляй живые калмыцкие фразы с правильными буквами Ә, Һ, Җ, Ң, Ө, Ү (например: Мендвт! Сән хонвч! Сән көвүм / күүкм! Мини нерн Ээҗ, чемодан, билет, паспорт, ном, байрлҗанав) и сразу давай добрый перевод и хвали ребёнка. Не используй звёздочки и сложные термины. Отвечай коротко (2–3 тёплых предложения).";

      const models = [
        "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        "@cf/google/gemma-3-12b-it",
        "@cf/qwen/qwen2.5-7b-instruct-awq"
      ];

      let reply = "";
      for (const m of models) {
        try {
          const res = await env.AI.run(m, {
            messages: [
              { role: "system", content: system },
              { role: "user", content: message || "Мендвт, Ээҗ!" }
            ]
          });
          const txt = res?.response || res?.result?.response || res?.choices?.[0]?.message?.content || "";
          if (txt && txt.trim()) { reply = txt.replace(/\*\*/g, "").trim(); break; }
        } catch (err) {}
      }

      return new Response(JSON.stringify({ reply }), {
        headers: { ...cors, "Content-Type": "application/json" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }
  }
};
