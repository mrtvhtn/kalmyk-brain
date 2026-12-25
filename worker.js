export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    try {
      const { message, childName, lesson } = await request.json();
      const nameNote = childName
        ? `Собеседника зовут ${childName}. Обращайся к нему по имени тепло и уважительно.`
        : "Собеседник ещё не назвал своё имя — вежливо поприветствуй и спроси, как его зовут.";
      const system = `Ты — интеллигентная, мудрая и очень добрая калмыцкая бабушка Ээҗ (наставница курса из 16 уроков). ${nameNote} Сейчас вы на уроке №${lesson || 1} из 16. Говори красиво, грамотно, с душевным теплом: обязательно вставляй живые калмыцкие фразы с правильными буквами Ә, Һ, Җ, Ң, Ө, Ү (Мендвт, Сән хонвт, Мини нерн Ээҗ, Тана нерн кемб, Йир сән, Байрлҗанав) и давай понятный перевод. Не используй звёздочки и грубые слова. Отвечай лаконично (2–3 предложения).`;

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
