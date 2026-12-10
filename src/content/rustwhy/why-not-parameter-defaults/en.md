---

title: "Why No Default Parameters?"
description: "Default function arguments obscure call-site behavior and data flow; Rust keeps call sites explicit and confines defaults to type-level Default implementations."
lang: en
pubDate: "2022-02-26"
order: 4
---

## A Straightforward Answer

- One of Rust's core design principles is **be explicit**: keep everything visible in plain sight. Default function parameters work against that goal.
  - Functions describe behavior. A reader should see immediately from the function name and its call-site arguments what inputs drive that behavior, without having to jump back to the declaration to check hidden defaults.

- Default parameters also fragment data flow and hurt maintainability in larger codebases.
  - If you have ever tried reproducing a deep learning paper by reading someone else's Python code, you know how exhausting ubiquitous default arguments are. Look at a minimal example:

    ```python
    def layer(x, parameter=0.1, use_branch=False):
        if use_branch:
            return some_op(x, alpha=parameter)
        else:
            return x * parameter

    x0 = layer(y, 0.2, True)
    x1 = layer(x0)
    x2 = layer(x1, use_branch=False)
    ```

    Just as nobody enjoys chasing hardcoded absolute file paths buried in a script, nobody wants to trace defaults scattered across dozens of call sites.

## Are There No Defaults at All?

There is a deliberate middle ground: instead of attaching default values to function parameters, a **type** can opt in via `impl Default` to define a canonical default instance. Because that definition lives explicitly in one `impl Default for MyType` block rather than hiding at call sites, any reader can inspect all defaults in a single place without guesswork.
