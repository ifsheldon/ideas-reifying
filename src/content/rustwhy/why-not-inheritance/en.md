---

title: "Why No Inheritance?"
description: "From tight coupling and the circle-ellipse problem to deep class hierarchies, why Rust drops class inheritance in favor of composition, traits, generics, and trait objects."
lang: en
pubDate: "2021-12-05"
updatedDate: "2022-02-08"
order: 2
---

## Background

Inheritance is a staple of mainstream object-oriented languages, allowing a subclass to inherit some or all attributes, fields, and methods from a parent class. Languages typically split between single inheritance, where each class has at most one parent as in Java, and multiple inheritance, where a class can have several parents as in C++.

## Answer

Why does Rust leave out inheritance?

Here is the TL;DR version drawn from the [Rust Book](https://doc.rust-lang.org/book/ch17-01-what-is-oo.html):

- Inheritance often shares too much, forcing subclasses to accept fields, data, and methods they do not need.
- Class inheritance carries structural problems that are difficult to resolve cleanly.
- Rust can achieve the same engineering goals, namely code reuse and polymorphism, without class inheritance.

To unpack that properly, before asking "why not?", it helps to ask why languages added inheritance in the first place.

Some people assume inheritance defines object-oriented programming. Yet in _Design Patterns: Elements of Reusable Object-Oriented Software_, Erich Gamma, Richard Helm, Ralph Johnson, and John Vlissides (known as the Gang of Four) define OOP without mentioning inheritance once:

> Object-oriented programs are made up of objects. An _object_ packages both data and the procedures that operate on that data. The procedures are typically called _methods_ or _operations_.

As the Rust Book points out, inheritance historically served two practical goals:

1. Code reuse
2. Polymorphism

Even polymorphism is, to some extent, a mechanism for writing reusable code. That focus shows up directly in how class inheritance works: instead of re-declaring parent fields or rewriting parent methods, a programmer derives from the parent class and gets them for free.

That sounds purely beneficial. So why did Rust walk away?

Any software engineering textbook brings up the counterargument right away: **coupling**. Coupling measures how tightly components depend on one another. Between a parent class and a child class, coupling is about as tight as it gets. Think of relying on your parents to pay for everything as a kid: whenever an argument escalates, the final word is always "you live under my roof," and even if you are right, you have no leverage. Tight inheritance coupling creates a similar trap in code.

Follow tight coupling down the chain and four concrete problems emerge.

First, tight coupling dumps everything from the parent onto the child whether it fits or not. There is no free lunch in software design. What happens if a subclass needs a method with the same name as a parent method, yet different inputs or return types? You can layer function overloading on top, which only piles on more language complexity.

Second, method inheritance runs straight into conceptual contradictions like the [Circle-Ellipse Problem](https://en.wikipedia.org/wiki/Circle–ellipse_problem). Mathematically, a circle is a special kind of ellipse, so inheritance seems to dictate that `Circle` should subclass `Ellipse`. Now consider stretching an ellipse along its principal axes: apart from degenerate zero transforms, any stretched ellipse remains an ellipse, so it makes total sense for `Ellipse` to expose:

`Ellipse::stretch(stretch_principal_direction0: f32, stretch_principal_direction1: f32)`

If `Circle` inherits that method, you end up with the absurdity of stretching a circle non-uniformly and still calling it a circle, or hacking around the contradiction by throwing runtime exceptions. In small programs that feels trivial, yet it exposes a deep mismatch in inheritance modeling.

Third, allowing multiple parents introduces the [diamond problem](https://en.wikipedia.org/wiki/Multiple_inheritance#The_diamond_problem), along with ambiguous state layouts and initialization order headaches.

Fourth, once an inheritance tree grows several layers deep, keeping track of inherited state and behavior turns painful. Almost every developer has read an unfamiliar codebase, seen a field or method call inside a class, failed to find its definition there, and had to climb up through a parent, grandparent, or great-grandparent class just to understand what it does. Worse yet, without knowing every ancestor by heart, it is easy to reinvent a helper method that an ancestor already implemented under another name.

There is also a deeper question worth asking: why should reuse bundle data fields and behavioral methods together in one inseparable package? Fields store a type's internal state, while methods define behavior. Binding state and behavior together across inheritance boundaries locks every subclass into its ancestors' storage layout.

For all of these reasons, Rust sets class inheritance aside and rethinks code reuse from scratch.

For sharing behavior, Rust turns to **traits** with default method implementations. If a type fits the default behavior, it inherits the method body with no boilerplate. You can also express trait hierarchies through supertraits (covered in the [Rust Book](https://doc.rust-lang.org/book/ch19-03-advanced-traits.html#using-supertraits-to-require-one-traits-functionality-within-another-trait)), which we will compare with inheritance in the appendix.

For polymorphism, Rust separates compile-time and runtime cases. First, as the Rust Book explains:

> To many people, polymorphism is synonymous with inheritance. But it’s actually a more general concept that refers to code that can work with data of multiple types. For inheritance, those types are generally subclasses.
>
> Rust instead uses generics to abstract over different possible types and trait bounds to impose constraints on what those types must provide. This is sometimes called _bounded parametric polymorphism_.

That handles static polymorphism at compile time with zero runtime overhead. When you actually need heterogeneous collections at runtime, like storing different types that share behavior inside a single `Vec`, Rust provides dynamic dispatch via [trait objects](https://doc.rust-lang.org/book/ch17-02-trait-objects.html#using-trait-objects-that-allow-for-values-of-different-types).

By replacing inheritance with traits, coupling drops sharply. Implementing a trait never drags unrelated methods along, and because traits carry no fields, types never inherit hidden state. Diamond problems over data fields simply vanish. Method collisions across supertraits can still happen, and the appendix shows how Rust resolves them cleanly.

The circle-ellipse tension also disappears under composition. In Rust, `struct Circle` can wrap an `Ellipse` internally while choosing which operations to expose:

```rust
pub struct Ellipse {
    // ...
}

impl Ellipse {
    pub fn area(&self) {
        // ...
    }
    pub fn stretch(&mut self) {
        // ...
    }
}

pub struct Circle {
    e: Ellipse,
}

impl Circle {
    pub fn area(&self) {
        self.e.area()
    }
}
```

Rust modeling strongly favors **composition over inheritance**. Rather than implicitly copying parent internals, `Circle::area` explicitly delegates to `Ellipse::area`. You write a couple of extra forwarding lines, and in return every reader can trace dependencies directly from the source without hunting up an invisible class tree.

Put together, traits, generics with trait bounds, and explicit composition solve the real engineering needs behind inheritance while avoiding hidden coupling and rigid hierarchies.

Of course, someone always asks: "Fair enough, what if I refuse to write forwarding wrappers like `Circle::area` and want automatic method delegation anyway?" That brings us to the `Deref` anti-pattern in the appendix.

## References

- Rust Users Forum thread: [how to implement inheritance-like feature for rust](https://users.rust-lang.org/t/how-to-implement-inheritance-like-feature-for-rust/31159)
- Relevant Rust Book sections linked inline above

## Appendix

### How do supertraits differ from inheritance?

- A supertrait is still just a trait: it cannot declare data fields, so there is never any inherited state.
- Supertraits only describe behavioral dependencies between methods, rather than bundling data layout with implementation.
- Although two traits can still define methods with the same name, Rust avoids silent ambiguity and lets callers disambiguate explicitly using [fully qualified syntax](https://doc.rust-lang.org/book/ch19-03-advanced-traits.html#fully-qualified-syntax-for-disambiguation-calling-methods-with-the-same-name):

  ```rust
  pub trait Say {
      fn say_something(&self) {
          println!("yummy")
      }
  }

  pub trait EatApple: Eat + Say {
      fn eat_something(&self) {
          println!("Eat something, maybe Apple?");
          self.say_something()
      }
      fn eat_apple(&self) {
          println!("Eat Apple")
      }
  }

  pub trait EatPear: Eat + Say {
      fn eat_something(&self) {
          println!("Eat something, maybe Pear?");
          self.say_something()
      }
      fn eat_pear(&self) {
          println!("Eat pear")
      }
  }

  struct People;

  impl Eat for People {}

  impl Say for People {}

  impl EatPear for People {}

  fn main() {
      let p = People;
      Eat::eat_something(&p); // OK
      p.eat_something() // compile error
  }
  ```

### The `Deref` Anti-pattern

Adapted from [Rust Design Patterns](https://rust-unofficial.github.io/patterns/anti_patterns/deref.html).

In Rust, the `Deref` trait exists to power smart pointers such as `Box<T>`:

```rust
pub trait Deref {
    type Target: ?Sized;
    fn deref(&self) -> &Self::Target;
}
```

Because `Target` can name any type, people occasionally abuse `Deref` to fake OOP inheritance by dereferencing a child struct into its inner field:

```rust
struct Foo {}

impl Foo {
    fn m(&self) {
        //..
    }
}

struct Bar {
    f: Foo,
}

impl Deref for Bar {
    type Target = Foo;
    fn deref(&self) -> &Foo {
        &self.f
    }
}

fn main() {
    let b = Bar { f: Foo {} };
    b.m();
}
```

Here `b.m()` silently desugars into `b.deref().m()`, mimicking method inheritance.

**Strongly avoid doing this outside smart pointers.** Even inside a single crate, `struct Foo`, `struct Bar`, and `impl Deref for Bar` can live in completely different modules miles apart, making `b.m()` surprisingly hard for readers and IDEs to trace back to `Foo::m`. Be kind to whoever maintains the codebase next.
