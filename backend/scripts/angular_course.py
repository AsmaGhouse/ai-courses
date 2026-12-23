from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.course import CodeExample, Course, CourseLevel, Lesson, Module
from app.models.quiz import AnswerOption, Question, Quiz


def _add_lesson(
    db: Session,
    module: Module,
    title: str,
    sequence: int,
    minutes: int,
    objectives: list[str],
    content: str,
    transcript: str,
    code_title: str,
    code_source: str,
    code_expl: str,
    q_prompt: str,
    options: list[tuple[str, bool]],
    q_expl: str,
) -> None:
    lesson = Lesson(
        module_id=module.id,
        title=title,
        sequence=sequence,
        objectives=objectives,
        content_markdown=content,
        transcript=transcript,
        estimated_minutes=minutes,
    )
    db.add(lesson)
    db.flush()

    db.add(
        CodeExample(
            lesson_id=lesson.id,
            title=code_title,
            language="tsx",
            source_code=code_source,
            explanation=code_expl,
            sequence=1,
        )
    )
    quiz = Quiz(lesson_id=lesson.id, passing_score=70, attempt_limit=5, published=True)
    db.add(quiz)
    db.flush()

    question = Question(
        quiz_id=quiz.id,
        type="single_choice",
        prompt=q_prompt,
        explanation=q_expl,
        points=1,
        sequence=1,
    )
    db.add(question)
    db.flush()

    for text, is_correct in options:
        db.add(AnswerOption(question_id=question.id, text=text, is_correct=is_correct))


def seed_angular_course(db: Session, admin_id: str) -> None:
    existing = db.scalar(select(Course).where(Course.slug == "angular-22-complete-course"))
    if existing:
        if len(existing.levels) == 1 and len(existing.levels[0].modules) == 24:
            return
        db.delete(existing)
        db.flush()

    course = Course(
        slug="angular-22-complete-course",
        title="Angular 22 Complete Course (Beginner to Senior)",
        description=(
            "End-to-end modern Angular 22 curriculum across 24 modules: Standalone Components, "
            "Signals, Signal Forms, built-in control flow (@if/@for/@defer), RxJS, HttpClient, "
            "NgRx Signal Store, SSR/Hydration, Testing, Security, Enterprise Architecture, and AI Integration."
        ),
        topics=["Angular 22", "TypeScript", "Signals", "RxJS", "SSR", "AI"],
        status="published",
        created_by=admin_id,
    )
    db.add(course)
    db.flush()

    level = CourseLevel(
        course_id=course.id,
        name="Complete Angular 22 Path (24 Modules)",
        sequence=1,
        is_default=True,
        required_score=75,
    )
    db.add(level)
    db.flush()

    modules_data = [
        (
            "Module 1: Web Development Foundations",
            "1.1 Angular Foundations, SPA & TypeScript Essentials",
            15,
            [
                "Compare Angular vs React vs Vue and AngularJS vs modern Angular",
                "Understand SPA, CSR, SSR, HTML5/CSS3, ES6+, and TypeScript types/generics",
                "Use optional chaining (?.), nullish coalescing (??), async/await, and decorators",
            ],
            (
                "Modern Angular is a batteries-included TypeScript framework for building scalable SPAs and SSR apps.\n\n"
                "Core foundations include TypeScript interfaces, generics, union/intersection types, ES modules, "
                "optional chaining (`?.`), nullish coalescing (`??`), Promises/async-await, and decorators."
            ),
            "Welcome to Angular 22! Before building components, let's master TypeScript interfaces, generics, optional chaining, and async/await.",
            "TypeScriptFoundations.tsx",
            "import { useState } from 'react';\n\ninterface CourseMeta<T> {\n  title: string;\n  version: number;\n  extra?: T;\n}\n\nexport function TypeScriptFoundations() {\n  const [meta] = useState<CourseMeta<{ mode: string }>>({ title: 'Angular', version: 22 });\n  const mode = meta.extra?.mode ?? 'Standalone + Signals';\n  return (\n    <div>\n      <h3>{meta.title} {meta.version}</h3>\n      <p>Architecture: <strong>{mode}</strong></p>\n    </div>\n  );\n}",
            "Demonstrates TypeScript generics, optional chaining (?.), and nullish coalescing (??).",
            "Which TypeScript operator returns the right-hand value only when the left side is null or undefined?",
            [("Nullish coalescing (??)", True), ("Logical AND (&&)", False)],
            "The ?? operator falls back only on null or undefined, preserving 0 or empty strings.",
        ),
        (
            "Module 2: Angular 22 Setup and Architecture",
            "2.1 Angular CLI, Standalone Bootstrap & ApplicationConfig",
            14,
            [
                "Create an Angular 22 workspace with Angular CLI and inspect angular.json, package.json, tsconfig.json",
                "Bootstrap standalone apps with bootstrapApplication(), ApplicationConfig, provideRouter(), and provideHttpClient()",
            ],
            (
                "Angular 22 uses a **standalone-first architecture** without NgModules.\n\n"
                "`main.ts` calls `bootstrapApplication(AppComponent, appConfig)`, where `app.config.ts` registers "
                "application-wide providers like `provideRouter(routes)` and `provideHttpClient()`."
            ),
            "In Angular 22, bootstrapApplication and ApplicationConfig replace NgModule boilerplate with clean functional providers.",
            "BootstrapConfigDemo.tsx",
            "import { useState } from 'react';\n\nexport function BootstrapConfigDemo() {\n  const [providers, setProviders] = useState(['provideRouter(routes)', 'provideHttpClient()']);\n  return (\n    <div>\n      <h3>app.config.ts Providers</h3>\n      <ul>{providers.map((p) => <li key={p}><code>{p}</code></li>)}</ul>\n      <button onClick={() => setProviders((list) => list.includes('provideZonelessChangeDetection()') ? list : [...list, 'provideZonelessChangeDetection()'])}>\n        Add Zoneless Provider\n      </button>\n    </div>\n  );\n}",
            "Click Add Zoneless Provider to inspect how ApplicationConfig composes functional providers.",
            "Which function boots a modern standalone Angular 22 application in main.ts?",
            [("bootstrapApplication()", True), ("platformBrowserDynamic().bootstrapModule()", False)],
            "bootstrapApplication(AppComponent, appConfig) is the standard standalone entry point.",
        ),
        (
            "Module 3: Components and Templates",
            "3.1 Standalone Components, Smart/Presentational & Host Bindings",
            14,
            [
                "Build standalone components with @Component metadata, imports, and styles",
                "Separate smart (container) and presentational components",
                "Configure host bindings and host listeners cleanly",
            ],
            (
                "Every Angular UI unit is a **Component** decorated with `@Component({ selector, imports, template, host })`.\n\n"
                "Smart components manage state/services, while presentational components focus on pure UI rendering and composition."
            ),
            "Standalone components declare their own imports directly, making composition and lazy loading effortless.",
            "HostBindingDemo.tsx",
            "import { useState } from 'react';\n\nexport function HostBindingDemo() {\n  const [active, setActive] = useState(false);\n  return (\n    <div style={{ padding: 12, borderRadius: 10, border: active ? '2px solid #4f46e5' : '1px solid #334155' }}>\n      <p>Host class active: <strong>{String(active)}</strong></p>\n      <button onClick={() => setActive((v) => !v)}>Trigger Host Listener</button>\n    </div>\n  );\n}",
            "Simulates Angular host bindings ([class.active]) and host listeners ((click)).",
            "In modern Angular, what is the role of a presentational component?",
            [("Render UI purely from inputs and emit outputs", True), ("Directly manage database connections", False)],
            "Presentational components stay reusable by relying on inputs and outputs.",
        ),
        (
            "Module 4: Angular Data Binding",
            "4.1 Interpolation, Property, Event, Two-Way & Template Variables",
            13,
            [
                "Use interpolation {{ }}, property [prop], event (event), and two-way [(ngModel)] binding",
                "Apply attribute, class, and style bindings plus $event and #templateRef variables",
            ],
            (
                "Angular connects templates and TypeScript classes via four core bindings:\n"
                "- Interpolation `{{ value }}`\n"
                "- Property binding `[disabled]=\"isBusy\"`\n"
                "- Event binding `(click)=\"onSave($event)\"`\n"
                "- Two-way binding `[(ngModel)]=\"name\"`"
            ),
            "Data binding keeps your Angular template and component class synchronized automatically.",
            "DataBindingDemo.tsx",
            "import { useState } from 'react';\n\nexport function DataBindingDemo() {\n  const [name, setName] = useState('Angular Developer');\n  return (\n    <div>\n      <input value={name} onChange={(e) => setName(e.target.value)} placeholder=\"Two-way binding\" />\n      <p>Interpolation: <strong>Hello, {name}!</strong></p>\n    </div>\n  );\n}",
            "Type in the input to see two-way binding and interpolation update live.",
            "Which Angular syntax represents two-way data binding (banana-in-a-box)?",
            [("[(ngModel)]", True), ("{{ ngModel }}", False)],
            "[(ngModel)] combines property binding [] and event binding () for two-way sync.",
        ),
        (
            "Module 5: Angular Template Syntax and Control Flow",
            "5.1 Built-in @if, @for (track), @switch, @let & Content Projection",
            15,
            [
                "Use modern built-in control flow: @if/@else, @for with track and @empty, @switch/@case",
                "Declare local template variables with @let and project content with ng-content slots",
            ],
            (
                "Angular's built-in control flow (`@if`, `@for ...; track item.id`, `@empty`, `@switch`, `@let`) "
                "replaces `*ngIf`/`*ngFor` with better type checking and performance.\n\n"
                "Use `<ng-content select=\"[header]\">` for multi-slot content projection with fallback content."
            ),
            "Built-in @if, @for with mandatory track, @switch, and @let make Angular templates faster and cleaner.",
            "ControlFlowDemo.tsx",
            "import { useState } from 'react';\n\nexport function ControlFlowDemo() {\n  const [items, setItems] = useState([{ id: 1, name: '@if' }, { id: 2, name: '@for + track' }, { id: 3, name: '@let' }]);\n  return (\n    <div>\n      <button onClick={() => setItems([])}>Test @empty</button>{' '}\n      <button onClick={() => setItems([{ id: 1, name: '@if' }, { id: 2, name: '@for + track' }])}>Restore</button>\n      {items.length === 0 ? <p>No items (@empty block rendered)</p> : <ul>{items.map((i) => <li key={i.id}>{i.name}</li>)}</ul>}\n    </div>\n  );\n}",
            "Toggle between populated list (@for + track) and empty state (@empty).",
            "Why is `track` required in Angular's built-in `@for` block?",
            [("So Angular can efficiently identify and reuse DOM nodes across updates", True), ("To encrypt template strings", False)],
            "track gives Angular a stable identity key for fast DOM diffing.",
        ),
        (
            "Module 6: Component Communication",
            "6.1 Signal input(), output(), model() & Signal Queries (viewChild)",
            14,
            [
                "Communicate between parent and child using signal input(), output(), and two-way model()",
                "Compare modern signal APIs with legacy @Input()/@Output() and EventEmitter",
                "Query child elements with viewChild(), viewChildren(), contentChild(), and contentChildren()",
            ],
            (
                "Modern Angular uses `input<T>()`, `output<T>()`, and two-way `model<T>()` alongside signal-based "
                "queries `viewChild()` and `contentChild()` for reactive, type-safe component communication."
            ),
            "Signal-based input(), output(), and model() make parent-child communication reactive and strictly typed.",
            "ComponentCommDemo.tsx",
            "import { useState } from 'react';\n\nfunction ChildCounter({ count, onChange }: { count: number; onChange: (n: number) => void }) {\n  return <button onClick={() => onChange(count + 1)}>Child model(): {count}</button>;\n}\n\nexport function ParentHost() {\n  const [total, setTotal] = useState(1);\n  return (\n    <div>\n      <p>Parent value: <strong>{total}</strong></p>\n      <ChildCounter count={total} onChange={setTotal} />\n    </div>\n  );\n}",
            "Simulates Angular's two-way model() signal binding between parent and child.",
            "Which Angular signal API creates a writable two-way bindable input/output pair?",
            [("model()", True), ("viewChildren()", False)],
            "model() creates a writable signal that supports two-way [(prop)] binding.",
        ),
        (
            "Module 7: Angular Signals and Reactivity",
            "7.1 signal(), computed(), effect(), linkedSignal() & resource()/httpResource()",
            18,
            [
                "Create and derive reactive state with signal(), set(), update(), asReadonly(), and computed()",
                "Manage side effects with effect() and untracked(), plus dependent state with linkedSignal()",
                "Load async data reactively with resource() and httpResource()",
            ],
            (
                "**Signals** are the core reactive primitive of Angular 22:\n"
                "- `signal(0)` holds reactive state (`set`, `update`, `asReadonly`)\n"
                "- `computed(() => count() * 2)` derives memoized values automatically\n"
                "- `linkedSignal()` resets derived writable state when a source signal changes\n"
                "- `resource()` and `httpResource()` manage async loading, error, and value signals."
            ),
            "Signals power fine-grained reactivity in Angular 22—from signal() and computed() to linkedSignal() and httpResource().",
            "SignalsDemo.tsx",
            "import { useMemo, useState } from 'react';\n\nexport function SignalsDemo() {\n  const [price, setPrice] = useState(40);\n  const [qty, setQty] = useState(2);\n  const total = useMemo(() => price * qty, [price, qty]); // like computed(() => price() * qty())\n  return (\n    <div>\n      <p>Price: ${price} × Qty: {qty} = <strong>${total}</strong> (computed)</p>\n      <button onClick={() => setQty((q) => q + 1)}>qty.update(q =&gt; q + 1)</button>{' '}\n      <button onClick={() => setPrice(50)}>price.set(50)</button>\n    </div>\n  );\n}",
            "Demonstrates reactive signal updates (set/update) and automatic computed() derivation.",
            "Which Signal primitive creates a memoized, read-only value derived from other signals?",
            [("computed()", True), ("effect()", False)],
            "computed() lazily derives and caches a value whenever its signal dependencies change.",
        ),
        (
            "Module 8: Directives and Pipes",
            "8.1 Custom Directives, Host Directives & Pure/Impure Pipes",
            13,
            [
                "Build custom attribute and structural directives and compose behavior with hostDirectives",
                "Format template values with built-in pipes (Date, Currency, Async) and pure custom pipes",
            ],
            (
                "Directives attach reusable behavior to DOM elements, and the **Directive Composition API** (`hostDirectives`) "
                "lets components compose directives cleanly.\n\n"
                "**Pipes** transform display values in templates; prefer **pure pipes** for optimal performance."
            ),
            "Directives enhance DOM elements while pure pipes transform template data efficiently.",
            "PipeDemo.tsx",
            "import { useState } from 'react';\n\nfunction titleCasePipe(text: string) {\n  return text.replace(/\\w\\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());\n}\n\nexport function PipeDemo() {\n  const [raw, setRaw] = useState('angular 22 custom pipe');\n  return (\n    <div>\n      <input value={raw} onChange={(e) => setRaw(e.target.value)} />\n      <p>Transformed: <strong>{titleCasePipe(raw)}</strong></p>\n    </div>\n  );\n}",
            "Type text to see a pure TitleCase pipe transform it immediately.",
            "Why are pure pipes preferred over impure pipes in Angular?",
            [("Pure pipes only re-run when their input reference or primitive value changes", True), ("Impure pipes cannot accept arguments", False)],
            "Pure pipes avoid recalculating on every single change detection cycle.",
        ),
        (
            "Module 9: Lifecycle Hooks and Change Detection",
            "9.1 Lifecycle Hooks, DestroyRef, OnPush & Zoneless Angular",
            15,
            [
                "Use ngOnInit, ngOnChanges, ngAfterViewInit, ngOnDestroy, DestroyRef, and takeUntilDestroyed()",
                "Optimize rendering with OnPush, Signals, and Zoneless Angular change detection",
            ],
            (
                "Angular components move through lifecycle hooks from `ngOnChanges`/`ngOnInit` to `ngAfterViewInit` and `ngOnDestroy`.\n\n"
                "Modern Angular pairs `DestroyRef` + `takeUntilDestroyed()` with **OnPush**, **Signals**, and **Zoneless** "
                "change detection to eliminate unnecessary tree checks."
            ),
            "Combine OnPush, Signals, DestroyRef, and Zoneless Angular for blazing-fast rendering.",
            "LifecycleDemo.tsx",
            "import { useEffect, useState } from 'react';\n\nexport function LifecycleDemo() {\n  const [ticks, setTicks] = useState(0);\n  useEffect(() => {\n    console.log('ngOnInit: timer started');\n    const id = setInterval(() => setTicks((t) => t + 1), 1000);\n    return () => { clearInterval(id); console.log('DestroyRef cleanup: timer cleared'); };\n  }, []);\n  return <p>Active timer ticks: <strong>{ticks}s</strong> (check Console for lifecycle logs)</p>;\n}",
            "Watch ngOnInit and DestroyRef cleanup logs in the Console panel.",
            "Which modern Angular utility automatically unsubscribes an Observable when a component is destroyed?",
            [("takeUntilDestroyed()", True), ("markForCheck()", False)],
            "takeUntilDestroyed() ties an Observable subscription to DestroyRef automatically.",
        ),
        (
            "Module 10: Services and Dependency Injection",
            "10.1 @Injectable, inject(), Hierarchical DI & InjectionTokens",
            15,
            [
                "Create root and component-scoped services with @Injectable({ providedIn: 'root' })",
                "Inject dependencies using the modern inject() function and InjectionToken",
                "Configure useClass, useValue, useFactory, useExisting, and resolution modifiers (@Optional, @Self, @SkipSelf)",
            ],
            (
                "Angular's **Hierarchical Dependency Injection** lets you provide singletons (`providedIn: 'root'`) or "
                "feature/component-scoped instances.\n\n"
                "The modern `inject()` function provides cleaner type inference than constructor injection and works in "
                "functional guards, interceptors, and resolvers."
            ),
            "Angular's DI system with inject() and InjectionToken powers clean, testable, decoupled architecture.",
            "InjectionDemo.tsx",
            "import { useState } from 'react';\n\nconst API_TOKEN = { endpoint: '/api/v1/courses' };\n\nexport function InjectionDemo() {\n  const [calls, setCalls] = useState(0);\n  return (\n    <div>\n      <p>Injected Token Endpoint: <code>{API_TOKEN.endpoint}</code></p>\n      <button onClick={() => setCalls((c) => c + 1)}>Invoke Singleton Service ({calls})</button>\n    </div>\n  );\n}",
            "Illustrates an InjectionToken configuration consumed by a singleton service.",
            "Where can Angular's modern `inject()` function be called?",
            [("Inside an injection context (constructors, field initializers, functional guards/interceptors)", True), ("Inside any arbitrary setTimeout callback", False)],
            "inject() must run inside an active injection context.",
        ),
        (
            "Module 11: Angular Routing",
            "11.1 provideRouter(), Lazy Loading, Functional Guards & Resolvers",
            16,
            [
                "Configure routes with provideRouter(), RouterOutlet, RouterLink, child routes, and params",
                "Lazy-load standalone components with loadComponent() and feature routes with loadChildren()",
                "Protect navigation with functional CanActivate, CanDeactivate, CanMatch guards and resolvers",
            ],
            (
                "Angular Router supports lazy loading (`loadComponent`, `loadChildren`), route parameters, nested outlets, "
                "functional guards (`canActivate: [authGuard]`), and functional resolvers."
            ),
            "Functional route guards and loadComponent() keep Angular bundles small and navigation secure.",
            "RouterGuardDemo.tsx",
            "import { useState } from 'react';\n\nexport function RouterGuardDemo() {\n  const [authed, setAuthed] = useState(false);\n  const [route, setRoute] = useState('/catalog');\n\n  function navigate(target: string) {\n    if (target === '/dashboard' && !authed) {\n      console.log('canActivate guard blocked /dashboard -> redirecting to /login');\n      setRoute('/login');\n      return;\n    }\n    setRoute(target);\n  }\n\n  return (\n    <div>\n      <p>Current route: <code>{route}</code> | Auth: <strong>{authed ? 'Yes' : 'No'}</strong></p>\n      <button onClick={() => setAuthed((v) => !v)}>{authed ? 'Logout' : 'Login'}</button>{' '}\n      <button onClick={() => navigate('/dashboard')}>Go to /dashboard</button>\n    </div>\n  );\n}",
            "Try clicking Go to /dashboard before and after Login to see the functional canActivate guard.",
            "Which route property lazy-loads a single standalone component on demand?",
            [("loadComponent", True), ("redirectTo", False)],
            "loadComponent: () => import('./page.component').then(m => m.PageComponent) lazy-loads standalone components.",
        ),
        (
            "Module 12: Forms and Validation",
            "12.1 Template-Driven, Reactive Forms & Angular 22 Signal Forms",
            18,
            [
                "Compare Template-driven (NgModel), Reactive Forms (FormGroup/FormBuilder), and Angular 22 Signal Forms",
                "Build schema-driven forms with form(), schema(), [formField], and accessible error messages",
                "Implement custom synchronous/async validators and ControlValueAccessor (CVA)",
            ],
            (
                "Angular 22 stabilizes **Signal Forms** (`form()`, `schema()`, `[formField]`) alongside **Reactive Forms** "
                "and **Template-Driven Forms**.\n\n"
                "Signal Forms unify form state, schema validation, field metadata (touched/dirty/valid), and accessibility."
            ),
            "Angular 22 Signal Forms bring schema-driven validation and reactive field signals without FormGroup boilerplate.",
            "SignalFormDemo.tsx",
            "import { useState } from 'react';\n\nexport function SignalFormDemo() {\n  const [email, setEmail] = useState('');\n  const [touched, setTouched] = useState(false);\n  const valid = email.includes('@') && email.length >= 5;\n  return (\n    <div>\n      <input value={email} onBlur={() => setTouched(true)} onChange={(e) => setEmail(e.target.value)} placeholder=\"Enter email\" />\n      {touched && !valid && <p style={{ color: '#fda4af' }}>Please enter a valid email address.</p>}\n      <p>Field valid: <strong>{String(valid)}</strong></p>\n    </div>\n  );\n}",
            "Simulates Angular 22 Signal Form field state (value, touched, schema validation).",
            "Which new Angular 22 API stabilizes signal-based, schema-driven forms?",
            [("Signal Forms — form(), schema(), and [formField]", True), ("NgModuleForms", False)],
            "Angular 22 Signal Forms use form(), schema(), and [formField] for reactive validation.",
        ),
        (
            "Module 13: RxJS and Reactive Programming",
            "13.1 Observables, Subjects, Flattening Operators & Memory Safety",
            18,
            [
                "Master Observable, Subject, BehaviorSubject, ReplaySubject, and cold vs hot streams",
                "Choose between switchMap, mergeMap, concatMap, and exhaustMap",
                "Combine streams (combineLatest, forkJoin), handle errors (catchError, retry), and prevent leaks",
            ],
            (
                "RxJS excels at complex async event streams:\n"
                "- `switchMap` cancels previous in-flight requests (ideal for typeahead search)\n"
                "- `exhaustMap` ignores new triggers while busy (ideal for login/submit buttons)\n"
                "- `concatMap` queues in order; `mergeMap` runs in parallel\n"
                "- Always prevent memory leaks with `AsyncPipe` or `takeUntilDestroyed()`."
            ),
            "Understanding switchMap, exhaustMap, combineLatest, and takeUntilDestroyed is essential for senior Angular engineers.",
            "RxjsOperatorsDemo.tsx",
            "import { useState } from 'react';\n\nexport function RxjsOperatorsDemo() {\n  const [log, setLog] = useState<string[]>(['Click to compare switchMap vs exhaustMap']);\n  function simulate(op: string) {\n    const msg = op === 'switchMap'\n      ? 'switchMap: cancelled previous request, kept latest'\n      : 'exhaustMap: ignored duplicate click while request active';\n    setLog((prev) => [msg, ...prev.slice(0, 3)]);\n  }\n  return (\n    <div>\n      <button onClick={() => simulate('switchMap')}>Simulate switchMap</button>{' '}\n      <button onClick={() => simulate('exhaustMap')}>Simulate exhaustMap</button>\n      <ul>{log.map((l, i) => <li key={i}>{l}</li>)}</ul>\n    </div>\n  );\n}",
            "Compare how switchMap and exhaustMap handle rapid user events.",
            "Which RxJS operator cancels the previous inner Observable when a new value arrives?",
            [("switchMap()", True), ("concatMap()", False)],
            "switchMap cancels the prior inner subscription, making it ideal for live search.",
        ),
        (
            "Module 14: HTTP Client and API Integration",
            "14.1 HttpClient, Functional Interceptors & httpResource()",
            15,
            [
                "Configure provideHttpClient(withInterceptors([...])) for typed REST calls",
                "Build functional auth, logging, and error interceptors plus httpResource() queries",
                "Integrate Angular cleanly with a Python FastAPI backend",
            ],
            (
                "Register `provideHttpClient(withFetch(), withInterceptors([authInterceptor, errorInterceptor]))` in `app.config.ts`.\n\n"
                "Use `httpResource()` for declarative GET queries and `HttpClient` for mutations, uploads, and cancellation."
            ),
            "Functional HTTP interceptors and httpResource() make FastAPI integration clean and type-safe.",
            "HttpInterceptorDemo.tsx",
            "import { useState } from 'react';\n\nexport function HttpInterceptorDemo() {\n  const [status, setStatus] = useState('Idle');\n  async function sendRequest() {\n    setStatus('Interceptor attached Bearer token -> GET /api/v1/courses...');\n    await new Promise((r) => setTimeout(r, 400));\n    setStatus('200 OK — Loaded 2 courses from FastAPI');\n  }\n  return (\n    <div>\n      <p>Status: <strong>{status}</strong></p>\n      <button onClick={sendRequest}>Send Intercepted Request</button>\n    </div>\n  );\n}",
            "Simulates an Angular functional auth interceptor attaching headers to an API request.",
            "How do you register functional HTTP interceptors in standalone Angular?",
            [("provideHttpClient(withInterceptors([authInterceptor]))", True), ("HttpModule.forRoot()", False)],
            "withInterceptors() registers functional interceptors inside provideHttpClient().",
        ),
        (
            "Module 15: State Management",
            "15.1 Signals State, NgRx Store & NgRx Signal Store",
            16,
            [
                "Structure component, service, and feature-level state with Signals and RxJS",
                "Understand NgRx Store (Actions, Reducers, Selectors, Effects) and NgRx Signal Store",
                "Persist and hydrate state safely with localStorage/sessionStorage",
            ],
            (
                "Start simple with **Signal-based service state** (`signal()` + `computed()`), and scale to **NgRx Signal Store** "
                "(`signalStore`, `withState`, `withComputed`, `withMethods`) or classic **NgRx Store** for large multi-team apps."
            ),
            "Choose the lightest state tool that fits: Signal services for most features, NgRx Signal Store for complex shared state.",
            "SignalStoreDemo.tsx",
            "import { useState } from 'react';\n\nexport function SignalStoreDemo() {\n  const [items, setItems] = useState(['Signals', 'NgRx Signal Store']);\n  return (\n    <div>\n      <p>Store count (computed): <strong>{items.length}</strong></p>\n      <button onClick={() => setItems((s) => [...s, `Feature #${s.length + 1}`])}>patchState(addFeature)</button>\n    </div>\n  );\n}",
            "Demonstrates immutable state updates and derived computed counts in a Signal Store.",
            "Which NgRx library provides a lightweight, Signal-first API with withState, withComputed, and withMethods?",
            [("NgRx Signal Store", True), ("NgRx Router Legacy", False)],
            "NgRx Signal Store combines Signals with structured, extensible store composition.",
        ),
        (
            "Module 16: Angular 22 Advanced APIs",
            "16.1 Render Hooks, Dynamic Components, @boundary/@error & Angular Aria",
            16,
            [
                "Use afterNextRender(), afterEveryRender(), and afterRenderEffect() for safe DOM work",
                "Create dynamic components via ViewContainerRef.createComponent()",
                "Isolate template errors with Angular 22 @boundary/@error and build accessible UI with Angular Aria & CDK",
            ],
            (
                "Angular 22 introduces template error boundaries (`@boundary`/`@error`), **Angular Aria** for accessible headless UI, "
                "and browser-safe render hooks (`afterNextRender`, `afterRenderEffect`)."
            ),
            "Master Angular 22's advanced APIs: render hooks, dynamic components, template error boundaries, and Angular Aria.",
            "ErrorBoundaryDemo.tsx",
            "import { useState } from 'react';\n\nexport function ErrorBoundaryDemo() {\n  const [hasError, setHasError] = useState(false);\n  return (\n    <div>\n      {hasError ? <p style={{ color: '#fbbf24' }}>@error fallback rendered safely! Subtree isolated.</p> : <p>Widget healthy inside @boundary</p>}\n      <button onClick={() => setHasError((e) => !e)}>{hasError ? 'Recover Widget' : 'Simulate Subtree Error'}</button>\n    </div>\n  );\n}",
            "Simulates isolating a failing template subtree with an @error fallback.",
            "Which hook runs once after the next browser render and is SSR-safe for DOM measurements?",
            [("afterNextRender()", True), ("ngDoCheck()", False)],
            "afterNextRender() executes only in the browser after rendering completes.",
        ),
        (
            "Module 17: Performance Optimization",
            "17.1 @defer Blocks, NgOptimizedImage, Virtual Scrolling & Profiling",
            15,
            [
                "Defer heavy UI with @defer (on viewport/interaction) + @placeholder, @loading, @error",
                "Optimize images with NgOptimizedImage and large lists with CDK virtual scrolling",
                "Profile with Angular DevTools, Lighthouse, and Core Web Vitals",
            ],
            (
                "Use `@defer (on viewport)` with `@placeholder` and `@loading` to split heavy widgets out of your initial bundle, "
                "`NgOptimizedImage` for LCP images, and `OnPush` + Signals for minimal change detection."
            ),
            "Deferring below-the-fold components with @defer dramatically improves initial load speed and Core Web Vitals.",
            "DeferBlockDemo.tsx",
            "import { useState } from 'react';\n\nexport function DeferBlockDemo() {\n  const [loaded, setLoaded] = useState(false);\n  return (\n    <div>\n      {!loaded ? (\n        <div>\n          <p>@placeholder: Heavy chart not loaded yet (0 KB fetched)</p>\n          <button onClick={() => setLoaded(true)}>Trigger @defer (on interaction)</button>\n        </div>\n      ) : (\n        <p>Deferred Analytics Chart Loaded!</p>\n      )}\n    </div>\n  );\n}",
            "Click the button to simulate an @defer (on interaction) lazy chunk load.",
            "Which Angular template block lazily loads a component chunk when it enters the viewport or on interaction?",
            [("@defer", True), ("@switch", False)],
            "@defer automatically code-splits and lazily loads deferred template dependencies.",
        ),
        (
            "Module 18: SSR, SSG, Hydration, and SEO",
            "18.1 Angular SSR, Prerendering, Incremental Hydration & SEO",
            15,
            [
                "Configure Angular SSR, server routes, prerendering (SSG), and event replay",
                "Understand full vs incremental hydration and avoid hydration mismatches",
                "Set dynamic page titles and meta tags with Title and Meta services",
            ],
            (
                "Angular SSR renders HTML on the server for fast First Contentful Paint and SEO, then **hydrates** on the client "
                "with **event replay** and **incremental hydration** (`@defer (hydrate on viewport)`)."
            ),
            "SSR, prerendering, and incremental hydration deliver fast SEO-friendly Angular apps without sacrificing interactivity.",
            "SsrSeoDemo.tsx",
            "import { useState } from 'react';\n\nexport function SsrSeoDemo() {\n  const [title, setTitle] = useState('Angular 22 SSR Guide');\n  return (\n    <div>\n      <input value={title} onChange={(e) => setTitle(e.target.value)} />\n      <p>SEO Meta Title: <code>&lt;title&gt;{title}&lt;/title&gt;</code></p>\n    </div>\n  );\n}",
            "Demonstrates updating dynamic SEO document metadata per route.",
            "What does Angular's Event Replay feature do during SSR hydration?",
            [("Captures early user clicks before hydration finishes and replays them once hydrated", True), ("Disables all click events permanently", False)],
            "Event replay ensures early interactions on server-rendered HTML are never lost.",
        ),
        (
            "Module 19: Testing Angular Applications",
            "19.1 Vitest, TestBed, Signal Testing, HttpTestingController & Playwright",
            16,
            [
                "Write fast unit tests with Vitest, TestBed, and ComponentFixture",
                "Test Signals, Signal Forms, Reactive Forms, Guards, and HTTP with HttpTestingController",
                "Automate end-to-end user journeys with Playwright in CI",
            ],
            (
                "Test Angular services, pipes, signals, and components with **Vitest** and `TestBed`, mock HTTP with "
                "`HttpTestingController`, and verify critical user flows end-to-end with **Playwright**."
            ),
            "Combining Vitest unit tests, HttpTestingController, and Playwright E2E tests gives confidence on every deploy.",
            "TestBedDemo.tsx",
            "import { useState } from 'react';\n\nexport function TestBedDemo() {\n  const [passed, setPassed] = useState<string[]>([]);\n  function runSuite() {\n    setPassed(['✓ Signal counter increments', '✓ HttpTestingController mocks GET /courses', '✓ AuthGuard blocks guest']);\n  }\n  return (\n    <div>\n      <button onClick={runSuite}>Run Vitest Suite</button>\n      <ul>{passed.map((t) => <li key={t}>{t}</li>)}</ul>\n    </div>\n  );\n}",
            "Click Run Vitest Suite to review the three core Angular testing layers.",
            "Which Angular testing utility verifies and flushes mocked HttpClient requests?",
            [("HttpTestingController", True), ("DomSanitizer", False)],
            "HttpTestingController intercepts HttpClient calls so unit tests never hit real networks.",
        ),
        (
            "Module 20: Security and Enterprise Angular",
            "20.1 XSS Sanitization, CSRF, Secure Auth & AI Prompt Security",
            15,
            [
                "Rely on Angular's built-in XSS sanitization and avoid unsafe innerHTML/DomSanitizer misuse",
                "Implement CSRF protection, HttpOnly cookie sessions, CORS/CSP, and backend RBAC",
                "Protect AI API keys on the backend and defend against prompt injection",
            ],
            (
                "Angular automatically sanitizes untrusted values bound in templates to prevent XSS.\n\n"
                "Never store LLM keys in Angular bundles—always proxy AI requests through your backend with auth, "
                "rate limits, and prompt-injection isolation."
            ),
            "Enterprise Angular security combines automatic XSS sanitization, HttpOnly cookies, CSP headers, and server-side AI keys.",
            "SecuritySanitizerDemo.tsx",
            "import { useState } from 'react';\n\nexport function SecuritySanitizerDemo() {\n  const [input, setInput] = useState('<script>alert(1)</script>Hello');\n  return (\n    <div>\n      <input value={input} onChange={(e) => setInput(e.target.value)} />\n      <p>Safely encoded output: <strong>{input}</strong></p>\n    </div>\n  );\n}",
            "Templates automatically encode HTML characters so script tags render as harmless text.",
            "Where should LLM/AI API keys be stored in an Angular application?",
            [("Strictly on the backend server (environment/secret manager), never in Angular bundles", True), ("Inside environment.prod.ts in the frontend", False)],
            "Anything in frontend bundles is visible to every browser user; secrets must stay server-side.",
        ),
        (
            "Module 21: Angular Project Architecture",
            "21.1 Feature-Based Architecture, Facades, SOLID & Nx Monorepos",
            15,
            [
                "Organize large apps by domain features (core, shared, features) using standalone components",
                "Apply Facade, Adapter, Repository patterns, SOLID principles, and feature flags",
                "Scale enterprise workspaces with Nx monorepos and code ownership",
            ],
            (
                "Structure enterprise Angular apps by **domain feature** rather than file type. Use **Facade services** to hide "
                "state/HTTP complexity from components, and **Nx** when sharing libraries across multiple apps."
            ),
            "Clean feature-based architecture and Facade services keep large Angular codebases maintainable as teams scale.",
            "ArchitectureDemo.tsx",
            "import { useState } from 'react';\n\nexport function ArchitectureDemo() {\n  const [layer, setLayer] = useState('Feature UI -> Facade Service -> API Adapter');\n  return (\n    <div>\n      <p>Clean Data Flow: <strong>{layer}</strong></p>\n      <button onClick={() => setLayer('Standalone UI -> Signal Facade -> Typed FastAPI Client')}>Show Modern Pattern</button>\n    </div>\n  );\n}",
            "Visualizes separation of concerns across UI, Facade, and API Adapter layers.",
            "What is the main benefit of the Facade pattern in enterprise Angular apps?",
            [("Decouples UI components from underlying state management and HTTP details", True), ("Eliminates TypeScript compilation", False)],
            "Facades expose a simple, stable API to components while encapsulating store and API details.",
        ),
        (
            "Module 22: Angular Developer Tooling and Deployment",
            "22.1 CLI Schematics, Docker + Nginx, GitHub Actions CI/CD & Upgrades",
            14,
            [
                "Customize Angular CLI builders, budgets, ESLint, Prettier, and strict TypeScript",
                "Containerize Angular with multi-stage Docker + Nginx and automate CI/CD in GitHub Actions",
                "Upgrade cleanly across versions with `ng update` and monitor production health",
            ],
            (
                "Ship Angular to production using multi-stage Docker builds (Node build stage → lightweight Nginx stage with "
                "`try_files $uri /index.html`), strict bundle budgets, and automated GitHub Actions pipelines."
            ),
            "Multi-stage Docker builds, Nginx SPA routing, and GitHub Actions CI/CD make Angular deployments repeatable and safe.",
            "DeploymentPipelineDemo.tsx",
            "import { useState } from 'react';\n\nexport function DeploymentPipelineDemo() {\n  const steps = ['npm ci', 'eslint + tsc', 'vitest', 'ng build --configuration production', 'Deploy to Nginx / Pages'];\n  const [done, setDone] = useState(0);\n  return (\n    <div>\n      <button onClick={() => setDone((d) => (d < steps.length ? d + 1 : 0))}>\n        {done < steps.length ? `Run Step ${done + 1}: ${steps[done]}` : 'Reset Pipeline'}\n      </button>\n      <ul>{steps.map((s, i) => <li key={s}>{i < done ? '✓' : '○'} {s}</li>)}</ul>\n    </div>\n  );\n}",
            "Step through a production Angular CI/CD deployment pipeline.",
            "Why does an Nginx config for an Angular SPA include `try_files $uri $uri/ /index.html;`?",
            [("So direct URL refreshes route to index.html and let Angular Router handle the path", True), ("To disable HTTPS", False)],
            "SPA deep links need the server to return index.html so Angular Router can resolve the route.",
        ),
        (
            "Module 23: AI Integration with Angular",
            "23.1 Streaming SSE Chatbots, FastAPI AI Gateway & Token Quotas",
            16,
            [
                "Connect Angular to a Python FastAPI AI gateway with streaming SSE/WebSocket responses",
                "Render markdown/code AI answers with loading, retry, and error fallback states",
                "Display token usage, enforce quotas, and protect against prompt injection",
            ],
            (
                "In AI-powered Angular apps, the frontend handles streaming UX, chat history, retry states, and markdown rendering, "
                "while FastAPI owns LLM secrets, prompt templates, quotas, and response validation."
            ),
            "Build responsive AI interfaces in Angular with streaming SSE updates, graceful fallbacks, and a secure FastAPI gateway.",
            "AiStreamDemo.tsx",
            "import { useState } from 'react';\n\nexport function AiStreamDemo() {\n  const [reply, setReply] = useState('');\n  async function streamAnswer() {\n    const chunks = ['Angular ', '22 ', 'Signals ', '+ ', 'FastAPI ', 'SSE ', 'streaming!'];\n    setReply('');\n    for (const c of chunks) {\n      await new Promise((r) => setTimeout(r, 140));\n      setReply((prev) => prev + c);\n    }\n  }\n  return (\n    <div>\n      <button onClick={streamAnswer}>Simulate SSE AI Stream</button>\n      <p>AI Tutor: <strong>{reply || '(waiting...)'}</strong></p>\n    </div>\n  );\n}",
            "Click Simulate SSE AI Stream to see incremental token streaming in the UI.",
            "Which web protocol is simplest for one-way token streaming from FastAPI to Angular?",
            [("Server-Sent Events (SSE)", True), ("FTP", False)],
            "SSE streams text tokens over standard HTTP with built-in reconnection.",
        ),
        (
            "Module 24: Real-World Projects and Interview Preparation",
            "24.1 4 Capstone Projects & Senior Angular Interview Prep",
            20,
            [
                "Architect 4 portfolio projects: Angular LMS, Enterprise Admin Dashboard, AI Angular Tutor, and Senior SSR App",
                "Prepare for senior Angular interviews: Signals, RxJS, DI, OnPush/Zoneless, SSR, Security, and System Design",
            ],
            (
                "Bring all 23 modules together in **4 Capstone Projects**:\n"
                "1. **Angular LMS** (Auth, Catalog, Player, Quizzes, Progress, Admin)\n"
                "2. **Enterprise Admin Dashboard** (Tables, Pagination, Dynamic Forms, RBAC)\n"
                "3. **AI Angular Tutor** (FastAPI + LLM streaming, Cartoon Teacher, History)\n"
                "4. **Senior SSR Production App** (Signals, RxJS, Tests, Docker, CI/CD)\n\n"
                "Review senior interview topics across Signals, RxJS, DI, Change Detection, Security, and System Design."
            ),
            "Congratulations on reaching Module 24! Build the four capstone projects and practice senior Angular system design.",
            "InterviewChecklistDemo.tsx",
            "import { useState } from 'react';\n\nconst TOPICS = ['Signals vs RxJS', 'Hierarchical DI', 'OnPush & Zoneless', 'Signal Forms', 'SSR & Hydration', 'XSS/CSRF Security'];\n\nexport function InterviewChecklistDemo() {\n  const [checked, setChecked] = useState<string[]>(['Signals vs RxJS']);\n  function toggle(t: string) {\n    setChecked((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]);\n  }\n  return (\n    <div>\n      <p>Interview Readiness: <strong>{checked.length}/{TOPICS.length}</strong></p>\n      {TOPICS.map((t) => (\n        <label key={t} style={{ display: 'block', marginBottom: 4 }}>\n          <input type=\"checkbox\" checked={checked.includes(t)} onChange={() => toggle(t)} /> {t}\n        </label>\n      ))}\n    </div>\n  );\n}",
            "Track your readiness across core Senior Angular interview topics.",
            "In a senior Angular system design interview, which combination gives the best runtime performance?",
            [("Standalone lazy routes, OnPush/Zoneless + Signals, @defer, and SSR hydration", True), ("Loading every module eagerly with Default change detection", False)],
            "Lazy routes, Signals, @defer, and SSR hydration minimize bundle size and render work.",
        ),
    ]

    for idx, (
        mod_title,
        lesson_title,
        minutes,
        objectives,
        content,
        transcript,
        code_title,
        code_source,
        code_expl,
        q_prompt,
        options,
        q_expl,
    ) in enumerate(modules_data, start=1):
        mod = Module(level_id=level.id, title=mod_title, sequence=idx)
        db.add(mod)
        db.flush()
        _add_lesson(
            db,
            mod,
            lesson_title,
            1,
            minutes,
            objectives,
            content,
            transcript,
            code_title,
            code_source,
            code_expl,
            q_prompt,
            options,
            q_expl,
        )
