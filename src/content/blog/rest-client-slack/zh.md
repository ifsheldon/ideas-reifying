---

title: "用几个 Serde 小技巧给 REST 客户端松松绑"
description: "借助几个 Serde 小技巧，让 REST 客户端在默认严格遵守 OpenAPI 规范的同时，也能按需灵活扩展"
lang: zh
pubDate: "2025-02-19"
order: 9
tags: ["rust", "web"]
cover: "./images/slack.png"
---

我一直在维护 [async-openai-wasm](https://crates.io/crates/async-openai-wasm) 这个 crate。过去它只能用来访问 OpenAI 官方的服务，请求和响应的结构体都把类型写得很死，用起来多少有点僵硬。如果想对接那些号称“兼容 OpenAI API”的第三方大模型服务，就得给它留出一点灵活度。

具体来说，客户端除了发送 OpenAI OpenAPI 规范里定义好的参数，还得能往请求里塞一些服务商自定义的额外字段；收到响应时，在正常解析符合规范的那部分数据之余，也要能把服务端额外返回的任意字段保留下来。

## `async-openai-wasm 0.27.3` 发布

从 `async-openai-wasm 0.27.3` 开始，你可以直接用它调用各种兼容 OpenAI API 的大模型服务了 🎉

比如最近大火的 DeepSeek R1，不管你走 DeepSeek 官方接口、OpenRouter，还是其他服务商都能直接连。以 OpenRouter 为例，按它的[文档要求](https://openrouter.ai/docs/api-reference/parameters#include-reasoning)，请求里必须额外带上 `include_reasoning` 字段，才能在 DeepSeek R1 的响应里拿到 `reasoning` 推理过程。

代码只要几十行：

```rust
use async_openai_wasm::config::OpenAIConfig;
use async_openai_wasm::types::{
    ChatCompletionRequestUserMessageArgs, CreateChatCompletionRequestArgs,
};
use async_openai_wasm::Client;
use futures::StreamExt;
use serde_json::json;

const OPENROUTER_REASONING_KEY: &str = "reasoning";
const OPENROUTER_BASEURL: &str = "https://openrouter.ai/api/v1";

#[tokio::main]
async fn main() {
    let test_key = std::env::var("TEST_API_KEY").unwrap();
    let client = Client::with_config(
        OpenAIConfig::new()
            .with_api_base(OPENROUTER_BASEURL)
            .with_api_key(test_key),
    );
    let request = CreateChatCompletionRequestArgs::default()
        .messages(vec![ChatCompletionRequestUserMessageArgs::default()
            .content("Hello! Do you know the Rust programming language?")
            .build()
            .unwrap()
            .into()])
        .model("deepseek/deepseek-r1")
        // OpenRouter 获取推理内容所需的额外参数
        // 详见 https://openrouter.ai/docs/api-reference/parameters#include-reasoning
        .extra_params(json!({
            "include_reasoning" : true
        }))
        .build()
        .unwrap();
    let mut result = client.chat().create_stream(request).await.unwrap();
    let mut reasoning = String::new();
    while let Some(result) = result.next().await {
        if let Ok(r) = result {
            // 从响应里取出 reasoning 字段
            let catch_all_return = r.choices[0].delta.return_catchall.as_ref();
            let reasoning_part = catch_all_return
                .and_then(|val| val.get(OPENROUTER_REASONING_KEY))
                .and_then(|r| r.as_str());
            if let Some(reasoning_part) = reasoning_part {
                reasoning.push_str(reasoning_part);
                println!("Reasoning Part: {reasoning_part}")
            }
        }
    }
    println!("Reasoning:\n{reasoning}");
}
```

`include_reasoning` 和 `reasoning` 这两个字段都不在 OpenAI 的 OpenAPI 规范里，所以老版本的 `async-openai-wasm` 既没法把它们塞进请求，也没法从响应里把它们解析出来。

以前这倒不算什么问题，直到最近我自己也想用这个 crate 去调 DeepSeek R1。

## 给 REST 客户端留点余地

于是我得给这个 crate 稍微做点扩展，好让它能灵活适配接下来还会不断冒出来的新模型和新服务，没准哪天就是 DeepSeek R2 了 :)

```rust
#[derive(Clone, Serialize, Default, Debug, Builder, Deserialize, PartialEq)]
pub struct CreateChatCompletionRequest {
    // 其余约 100 行参数省略 .....

    #[serde(skip_serializing_if = "Option::is_none")]
    #[serde(flatten)]
    pub extra_params: Option<serde_json::Value>,
}

#[derive(Debug, Deserialize, Serialize, Clone, PartialEq)]
pub struct ChatCompletionResponseMessage {
    // 其余约 20 行字段省略 .....

    /// 兜底接收服务商额外返回的任意字段，例如 `reasoning`
    #[serde(flatten)]
    pub return_catchall: Option<serde_json::Value>,
}
```

做法很简单：我在请求类型里加了 `extra_params`，在响应类型里加了 `return_catchall`。

其中 `#[serde(skip_serializing_if = "Option::is_none")]` 保证了当 `extra_params` 为 `None` 时，序列化出来的请求依然严格符合原有规范。

而 `#[serde(flatten)]` 负责把字段“拍平”：

- 序列化时，`extra_params` 里面的键值会被直接提升到外层结构体同一级。
- 反序列化时，`serde` 会把当前层级里没被其他已知字段认领的剩余字段，统统收进 `return_catchall`。

看下面这个测试代码会更直观：

```rust
#[derive(Serialize, Deserialize)]
pub struct Msg<T: Serialize> {
    pub required_field: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    #[serde(flatten)]
    pub extra_data: Option<T>
}

#[derive(Serialize)]
pub struct RequestExtraData {
    pub a: i8,
    pub b: String
}

#[test]
fn test_container_serde() {
    // 序列化
    let request_data = RequestExtraData {
        a: 1,
        b: "test_data".to_string()
    };
    let request_container = Msg {
        required_field: "test_container".to_string(),
        extra_data: Some(request_data)
    };
    assert_eq!(
         serde_json::to_string(&request_container).unwrap(),
        r#"{"required_field":"test_container","a":1,"b":"test_data"}"#
    );
    
    // 反序列化
    // 注意：如果服务端返回恶意构造的超大报文，下面这种写法会有风险；如果不信任服务端，建议定义明确的结构体
    type ResponseExtraData = serde_json::Value; 
    let json_string = r#"
{
    "required_field": "test",
    "extra_int": 1,
    "extra_float": 1.0,
    "extra_string": "str"
}"#;
    let response_container: Msg<ResponseExtraData> = serde_json::from_str(json_string).unwrap();
    assert_eq!(
        serde_json::to_string(&response_container).unwrap(), 
        r#"{"required_field":"test","extra_float":1.0,"extra_int":1,"extra_string":"str"}"#
    );
}
```

序列化时，`request_container` 会直接变成：

```json
{
  "required_field": "test_container",
  "a": 1,
  "b": "test_data"
}
```

而不是多套一层：

```json
{
  "required_field": "test_container",
  "extra_data": {
    "a": 1,
    "b": "test_data"
  }
}
```

反序列化时，`extra_int`、`extra_float` 和 `extra_string` 跟外层已知字段处在同一层级，属于多出来的字段，于是会被一并打包进 `ResponseExtraData`，也就是这里的 `serde_json::Value`。最终落在 `extra_data` 里的内容就是：

```
"extra_int": 1,
"extra_float": 1.0,
"extra_string": "str"
```

有一点需要留心：在响应类型里拿 `serde_json::Value` 做兜底字段其实**有安全隐患**。如果遇到恶意构造的超大响应报文，它可能会把服务器内存吃光甚至直接打崩。所以只在你信任服务商的前提下这么干；如果不放心，完全可以像 `Msg<RequestExtraData>` 那样，传入你自己明确定义的结构体来扩展消息容器。

> 顺带一提，[Serde 官方文档](https://serde.rs/attr-flatten.html)里还有更多结构体拍平的例子可以参考。

## 小结

把 `Option`、`#[serde(skip_serializing_if = "Option::is_none")]` 和 `#[serde(flatten)]` 组合起来，就能让 REST 客户端在默认严守 OpenAPI 规范的同时，按需获得足够的弹性。

祝写码愉快！

## 元数据

版本：0.0.1

日期：2025.02.19

许可证：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
