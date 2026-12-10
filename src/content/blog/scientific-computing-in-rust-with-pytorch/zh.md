---

title: "用 Rust 做科学计算"
description: "现阶段，直接在 Rust 里用 PyTorch 就行"
lang: zh
pubDate: "2025-08-07"
updatedDate: "2025-08-14"
order: 10
tags: ["rust", "scientific-computing"]
cover: "./images/rusty-torch.png"
showCover: true
---

网上有个段子：如果你想在网上求推荐好用的工具，别问“做 X 用什么好”，直接发帖说“做 X 根本就没有好用的工具，不服来辩”。照着这个套路，我大概会说：“Rust 生态里压根就没有真正趁手、能打的科学计算库” :) 作为一个铁杆 Rust 爱好者，我是真盼着有人能来打我的脸。

玩笑归玩笑，我遇到的实际问题是这样的：最近我在写量子模拟相关的张量网络代码。虽然 Python 和 Rust 并列是我最喜欢的两门语言，但代码一复杂起来，我还是非常渴望能有强大的类型系统帮我把把关，所以很自然地想搬到 Rust 上写。结果找了一圈，我居然找不到任何一个**纯 Rust 原生**的 crate，能同时支持复数、快速傅里叶变换，_外加_ LU、SVD、QR 这类矩阵分解。

我最后的解法是用 [`tch-rs`](https://github.com/LaurentMazare/tch-rs)，也就是 PyTorch 的 Rust 绑定。下面聊聊我踩出来的一些经验和体会。

> 开始之前先插播一个小**公告**：
>
> 我整理了一个开箱即用的项目模板，方便想在 Rust 里尝试科学计算的朋友省去配环境的折腾。在 [scientific-computing-rs](https://github.com/ifsheldon/scientific-computing-rs) 仓库里，我用 [`uv`](https://github.com/astral-sh/uv) 配好了 PyTorch 和相关 Python 依赖，直接克隆下来就能跑！

## Rust 科学计算库摸底

在决定用 `tch-rs` 之前，我先把市面上和科学计算以及 AI 相关的 Rust crate 调研了一圈，结论是纯 Rust 原生的库在功能完整度上都还差点意思。大致对比如下：

|        库 / 特性        | 线性代数：矩阵分解 | 反向传播：内置优化器与自动求导 | 复数 | 跨张量并行\* |
| :---------------------: | :----------------: | :----------------------------: | :--: | :----------: |
|        nalgebra         |         ✅         |               ❌               |  ✅  |      ✅      |
|          burn           |         ❌         |               ✅               |  ❌  |     ✅¹      |
|         candle          |         ❌         |               ✅               |  ❌  |      ✅      |
| tch-rs · 非纯 Rust 原生 |         ✅         |               ✅               |  ✅  |     ❌²      |

> \* 跨张量并行：这里指的是用多线程同时并行处理多个**相互独立**的张量，下文会细聊。

> 跨张量并行基准测试，基于我的 16 核 Mac：
>
> 1. `burn` 张量并行计算大约有 4 倍加速
> 2. `tch` 张量并行计算只有约 1.3 倍加速
>
> 作为对照，`nalgebra` 和 `candle` 在同样场景下的加速比约为 11 倍。

## 初探 `tch-rs`

跟 Python 版的 PyTorch 比起来，`tch-rs` 相当缺乏系统的文档、教程和示例。最让我意外的是，文档里居然连“怎么创建一个需要求梯度的普通张量”都没讲清楚，要知道绝大多数人入门 PyTorch 的第一步就是这个。

相比 PyTorch，`tch-rs` 多出了一个叫 `VarStore` 的概念，按文档说法用来在指定设备上“存储一个或多个网络层所使用的变量”；此外还有个 `Path`，文档解释是“带有关联命名路径的变量存储”，刚上手时着实有点绕。不过，哪怕只是对 $y = x^2$ 这样不涉及深度神经网络的简单计算图求梯度 $\frac{\partial y}{\partial x}$，代码也得写成下面这样：

```rust
use tch::nn::{Adam, VarStore};
use tch::{Device, Kind, Tensor};

let vs = VarStore::new(Device::Cpu);
let root = vs.root();
// 搭配优化器使用
let mut adam = Adam::default().build(&vs, 1e-1).unwrap();
// 在指定路径下创建变量，这里是 `root`
let v = root.randn("v", &[2, 2, 2, 2], 0.0, 1.0);
let v_copy = v.copy();
v_copy.print();
let loss = v.pow_tensor_scalar(2).sum(Kind::Float);
loss.backward();
// 也可以不用优化器，拿到梯度后按自己的方式更新张量
let gradient = v.grad();
assert!(gradient.allclose(&(2 * v.copy()), 1e-5, 1e-5, false));
adam.step();
adam.zero_grad();
v.print();
assert!(!v.allclose(&v_copy, 1e-5, 1e-5, false));
```

跟等价的那几行简单到不必列出来的 Python 版 PyTorch 代码相比，这么写确实啰嗦不少，但想换取强类型检查器的保驾护航，这点代价还算合理。话虽如此，这套 API 明明还可以设计得更清爽些。按 `tch-rs` 文档的说法，这些接口是从 [ocaml-torch](https://github.com/LaurentMazare/ocaml-torch) 自动生成的，真希望社区能再花点心思打磨一下接口设计，让它更有 Rust 的味道。

### 再聊聊并行

平时在 PyTorch 里聊起并行，大家想到的往往是在 GPU、NPU 这类加速器上跑并行计算。这当然是深度学习乃至机器学习的主力场景，PyTorch 会通过专门的算子把计算批量交给底层 C++ 代码和核函数去执行。但算子内部的批处理并不是并行的全部，我们很多时候还需要线程级并行，不管是在 CPU 还是 GPU 上。受限于全局解释器锁 GIL，Python 里并没有真正的多线程；虽说社区已经在推进无 GIL 化，但整个生态离适配完毕还有相当一段距离。这就意味着，下面这种再自然不过的写法，眼下在 Python 里还跑不起来：

```
tensors = [....] # 形状各异、没法拼成一个 batch 批处理的张量

对每个线程 i：
    取出 tensors 里的 tensor_i
    对 tensor_i 做一系列张量运算
```

好在 Rust 没有 GIL 的包袱。凭着无畏并发，理论上要在 Rust 里做这种跨张量并行简直手到擒来：开几个线程，处理好 `Sync` 和 `Send` 约束就完事了。然而就像前面表格里列的那样，其他几个库多少都能跑出并行加速，偏偏 `tch-rs` 几乎不支持跨张量并行。

下面是我用来测试 `tch-rs` 跨张量并行加速比的代码：

```rust
use rayon::prelude::*;
use std::hint::black_box;
use std::time::Instant;
use tch::{Device, Kind, Tensor, set_num_interop_threads, set_num_threads};

fn main() {
    let tensor_size = 200;
    let num_tensors = 2000;
    let repeat = 20;
    benchmark_parallelism_tch(tensor_size, num_tensors, repeat);
}

fn get_randn_tensors_tch(tensor_size: usize, num_tensors: usize) -> Vec<Tensor> {
    let tensor_size = tensor_size as i64;
    (0..num_tensors)
        .map(|_| Tensor::randn([tensor_size, tensor_size], (Kind::Float, Device::Cpu)))
        .collect()
}

fn benchmark_parallelism_tch(tensor_size: usize, num_tensors: usize, repeat: usize) {
    let core_num = num_cpus::get();
    set_num_threads(core_num as i32);
    set_num_interop_threads(core_num as i32);
    println!("core_num: {core_num}");
    rayon::ThreadPoolBuilder::new()
        .num_threads(core_num)
        .build_global()
        .unwrap();
    // 预热
    let _results: f64 = get_randn_tensors_tch(tensor_size, core_num)
        .into_par_iter()
        .map(|t| t.sum(Kind::Float).double_value(&[]))
        .sum();
    // 防止编译器把上面这行计算优化掉
    black_box(_results);

    let avg_time_parallel = (0..repeat)
        .map(|_| {
            let tensors = get_randn_tensors_tch(tensor_size, num_tensors);
            let now = Instant::now();
            let _sum: f64 = tensors
                .into_par_iter()
                .map(|t| t.sum(Kind::Float).double_value(&[]))
                .sum();
            let duration = now.elapsed();
            black_box(_sum);
            duration.as_secs_f64()
        })
        .sum::<f64>()
        / repeat as f64;

    let avg_time_serial = (0..repeat)
        .map(|_| {
            let tensors = get_randn_tensors_tch(tensor_size, num_tensors);
            let now = Instant::now();
            let _sum: f64 = tensors
                .into_iter()
                .map(|t| t.sum(Kind::Float).double_value(&[]))
                .sum();
            let duration = now.elapsed();
            black_box(_sum);
            duration.as_secs_f64()
        })
        .sum::<f64>()
        / repeat as f64;

    println!(
        "avg_time_parallel: {avg_time_parallel}s, avg_time_serial: {avg_time_serial}s, speedup: {}x",
        avg_time_serial / avg_time_parallel
    );
}
```

> 完整测试代码见我的仓库 [scientific-computing-rs](https://github.com/ifsheldon/scientific-computing-rs)。

我怀疑问题出在 `VarStore` 身上。翻一下它的源码定义就能看到：

```rust
#[derive(Debug)]
pub struct VarStore {
    pub variables_: Arc<Mutex<Variables>>,
    device: Device,
    kind: Kind,
}
```

里面赫然躺着一个 `Arc<Mutex<Variables>>`，对于存放在同一个 `VarStore` 里的张量来说，这把互斥锁恐怕就相当于一把变相的“GIL”。我暂时还没空继续往下深挖，但这个问题挺值得查清楚的。

既然 `tch-rs` 文档提到它在 `libtorch` 之上的 C API 代码生成源自 `ocaml-torch`，也许这把锁只是当初 OCaml 绑定留下来的历史包袱；但也不排除另一种可能：PyTorch 底层的部分接口本身就过度假设了 Python GIL 的存在，不加锁直接并发调用并不安全。如果有熟悉 PyTorch 内部实现的朋友，非常欢迎到[我在 tch-rs 仓库提的 issue](https://github.com/LaurentMazare/tch-rs/issues/966) 里指点一二。

## 一点感想

算上表格里没列出来的项目，Rust 社区里做科学计算或机器学习的框架其实已经有不少了，生态看着挺热闹。但逛一圈下来，总觉得大多数项目都在各自造不同形状的轮子：要么 API 还没打磨好，要么功能缺东少西，要么干脆已经停更了。我觉得 Rust 社区真该多向 PyTorch 的成功取取经。做科学计算和机器学习基础设施，与其一上来就追求底层工程创新、从头造轮子，不如先把开发者的使用体验打磨顺滑。高质量的数学底层和机器学习代码维护门槛极高，更不用说那些复杂的 GPU 加速核函数了。对 Rust 科学计算库来说，完全可以先尽可能复用 PyTorch 现成的算子和核函数，把精力集中在 API 设计与核心算法上。想要造一辆更快、更舒服的车，没必要先把现成的轮子全扔了重造。

## 元数据

版本：0.0.1

日期：2025.08.07

许可证：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
