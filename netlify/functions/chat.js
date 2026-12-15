
exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "只接受 POST 请求" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const message = body.message;

    if (typeof message !== "string" || !message.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "请输入游戏内容" })
      };
    }

    if (message.length > 1000) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "输入不能超过1000字" })
      };
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;

    if (!apiKey) {
      throw new Error("服务器没有配置 DeepSeek API Key");
    }

    const response = await fetch(
      "https://api.deepseek.com/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "deepseek-flash",
          thinking: { type: "disabled" },
          messages: [
            {
              role: "system",
              content: `你是恐怖互动文字游戏《规则之外》的主持人。
当前章节主题是《抖店：商家守则》。
玩家扮演一个接手神秘网店的商家。
你需要创造悬疑、恐怖、诡异的剧情。
每次根据玩家输入推进故事，并给出后果和下一步选择。
规则必须前后一致，不能随意改变已经发生的剧情。
这是虚构游戏，不代表真实平台政策。
每次回复控制在300字以内。
不要替玩家直接做决定。`
            },
            {
              role: "user",
              content: message.trim()
            }
          ],
          max_tokens: 600
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || "DeepSeek 请求失败");
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        reply: data.choices[0].message.content
      })
    };

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "AI 暂时无法回应，请稍后再试。"
      })
    };
  }
};
