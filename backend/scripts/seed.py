from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.course import CodeExample, Course, CourseLevel, Lesson, Module
from app.models.quiz import AnswerOption, Question, Quiz
from app.models.user import User
from scripts.angular_course import seed_angular_course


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


def seed_database(db: Session) -> None:
    Base.metadata.create_all(bind=engine)

    admin = db.scalar(select(User).where(User.email == "admin@ailearn.dev"))
    if not admin:
        admin = User(
            email="admin@ailearn.dev",
            password_hash=hash_password("AdminPass123!"),
            display_name="Course Author",
            role="admin",
        )
        db.add(admin)

    learner = db.scalar(select(User).where(User.email == "learner@ailearn.dev"))
    if not learner:
        learner = User(
            email="learner@ailearn.dev",
            password_hash=hash_password("LearnerPass123!"),
            display_name="Alex Learner",
            role="learner",
        )
        db.add(learner)
    db.flush()

    old_course = db.scalar(select(Course).where(Course.slug == "react-interactive-mastery"))
    if old_course:
        db.delete(old_course)
        db.flush()

    existing_course = db.scalar(select(Course).where(Course.slug == "react-19-interactive-mastery"))
    if existing_course:
        has_runnable_examples = (
            db.scalar(
                select(CodeExample).where(
                    CodeExample.title == "WindowWidth.tsx",
                    CodeExample.source_code.contains("export function WindowWidth"),
                )
            )
            is not None
        )
        if (
            has_runnable_examples
            and len(existing_course.levels) == 1
            and len(existing_course.levels[0].modules) == 6
        ):
            seed_angular_course(db, admin.id)
            db.commit()
            return
        db.delete(existing_course)
        db.flush()

    course = Course(
        slug="react-19-interactive-mastery",
        title="React 19 Interactive Mastery",
        description=(
            "Complete React 19 curriculum from JSX, props, and state to hooks, Context, "
            "useActionState, useOptimistic, use(), Suspense, and Server Components."
        ),
        topics=["React 19", "TypeScript", "Hooks", "Actions", "RSC"],
        status="published",
        created_by=admin.id,
    )
    db.add(course)
    db.flush()

    complete_level = CourseLevel(
        course_id=course.id,
        name="Complete React 19 Path (End-to-End)",
        sequence=1,
        is_default=True,
        required_score=75,
    )
    db.add(complete_level)
    db.flush()

    m1 = Module(level_id=complete_level.id, title="Module 1: Components, JSX & Rendering", sequence=1)
    m2 = Module(level_id=complete_level.id, title="Module 2: State & Interactivity", sequence=2)
    m3 = Module(level_id=complete_level.id, title="Module 3: Effects, Refs & Context", sequence=3)
    m4 = Module(level_id=complete_level.id, title="Module 4: Custom Hooks, Routing, Redux & Performance", sequence=4)
    m5 = Module(level_id=complete_level.id, title="Module 5: React 19 Actions & Optimistic UI", sequence=5)
    m6 = Module(level_id=complete_level.id, title="Module 6: use(), Suspense, Server Components & Testing", sequence=6)
    db.add_all([m1, m2, m3, m4, m5, m6])
    db.flush()

    lessons_spec = [
        (m1, "1.1 Your First React Component & JSX", 1, 8,
         ["Understand React function components", "Write valid JSX with curly-brace expressions"],
         "React apps are built from reusable components—functions that return UI. Inside JSX, curly braces {} embed expressions.",
         "Welcome to React 19! A component is a TypeScript function returning JSX.",
         "GreetingCard.tsx", "export function GreetingCard({ name }: { name: string }) {\n  return <h2>Hello, {name}!</h2>;\n}",
         "Curly braces {name} evaluate props inside JSX.",
         "What syntax embeds a JavaScript expression inside JSX?",
         [("Curly braces { }", True), ("Square brackets [ ]", False)],
         "JSX uses curly braces {} to evaluate expressions."),
        (m1, "1.2 Props, Children & Conditional Rendering", 2, 9,
         ["Compose components using children", "Render UI conditionally"],
         "Use the special children prop to wrap nested JSX, and return null when nothing should render.",
         "Props let parents customize children, while children makes wrapper components reusable.",
         "AlertBanner.tsx", "export function AlertBanner({ visible, children }: { visible: boolean; children: React.ReactNode }) {\n  if (!visible) return null;\n  return <div>{children}</div>;\n}",
         "Returning null renders nothing.",
         "What should a component return when it needs to render nothing?",
         [("null", True), ("throw new Error()", False)],
         "Returning null tells React to render nothing."),
        (m1, "1.3 Lists, Keys & Event Handling", 3, 10,
         ["Render arrays with .map()", "Assign stable unique key props"],
         "Transform arrays into JSX with .map() and give each item a stable key prop.",
         "Stable keys help React track list changes across re-renders.",
         "TopicList.tsx", "export function TopicList({ items }: { items: { id: string; label: string }[] }) {\n  return <ul>{items.map((i) => <li key={i.id}>{i.label}</li>)}</ul>;\n}",
         "key={i.id} gives React a stable identity.",
         "Why does React require a unique key prop on list items?",
         [("To efficiently match and update items across re-renders", True), ("To sort items alphabetically", False)],
         "Stable keys let React reconcile list changes accurately."),
        (m2, "2.1 Interactive State with useState", 1, 10,
         ["Initialize state with useState", "Use functional updates"],
         "State is data managed inside a component. Calling the setter schedules a re-render.",
         "With useState, React remembers values between renders.",
         "CounterButton.tsx", "import { useState } from 'react';\nexport function CounterButton() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount((c) => c + 1)}>Clicked {count}</button>;\n}",
         "Functional updates (c => c + 1) use the latest state.",
         "What does calling the setter function from useState do?",
         [("Updates state and schedules a re-render", True), ("Reloads the browser tab", False)],
         "Calling the useState setter schedules a component re-render."),
        (m2, "2.2 Controlled Forms & Lifting State Up", 2, 12,
         ["Bind inputs to React state", "Lift shared state to a common parent"],
         "Controlled inputs bind value to state and update via onChange. Lift shared state to the closest common parent so sibling components stay in sync.",
         "Lift state up to the closest common parent when siblings share data.",
         "SearchDemo.tsx",
         "import { useState } from 'react';\n\nfunction SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {\n  return <input value={value} onChange={(e) => onChange(e.target.value)} placeholder=\"Type to filter...\" />;\n}\n\nexport function SearchDemo() {\n  const [query, setQuery] = useState('');\n  const topics = ['JSX', 'useState', 'useEffect', 'useActionState'];\n  const filtered = topics.filter((t) => t.toLowerCase().includes(query.toLowerCase()));\n  return (\n    <div>\n      <SearchBox value={query} onChange={setQuery} />\n      <p>Matches ({filtered.length}): {filtered.join(', ') || 'None'}</p>\n    </div>\n  );\n}",
         "Try typing in the input—SearchDemo owns query state and shares it with SearchBox and the filtered list.",
         "How do two sibling components share the same state?",
         [("Lift state up to their closest common parent", True), ("Duplicate useState in both", False)],
         "Lifting state up keeps siblings in sync."),
        (m3, "3.1 Side Effects & Cleanup with useEffect", 1, 12,
         ["Sync with external systems", "Return cleanup functions"],
         "useEffect runs after render; return a cleanup function to unsubscribe or clear timers.",
         "Always specify dependencies and clean up subscriptions in useEffect.",
         "WindowWidth.tsx",
         "import { useEffect, useState } from 'react';\n\nexport function WindowWidth() {\n  const [width, setWidth] = useState(window.innerWidth);\n\n  useEffect(() => {\n    const onResize = () => setWidth(window.innerWidth);\n    window.addEventListener('resize', onResize);\n    return () => window.removeEventListener('resize', onResize);\n  }, []);\n\n  return (\n    <div>\n      <h3>Live Window Width</h3>\n      <p>Current preview width: <strong>{width}px</strong></p>\n    </div>\n  );\n}",
         "Cleanup removes the resize event listener automatically when the component unmounts.",
         "When does the cleanup function from useEffect run?",
         [("Before re-running the effect and on unmount", True), ("Only on button click", False)],
         "Cleanup runs before the next effect and on unmount."),
        (m3, "3.2 Refs & React 19 ref-as-a-Prop", 2, 10,
         ["Pass ref directly as a prop in React 19"],
         "In React 19, function components accept ref directly as a regular prop without forwardRef.",
         "React 19 lets you pass ref as a normal prop without forwardRef.",
         "FocusForm.tsx",
         "import { useRef } from 'react';\n\nexport function FocusForm() {\n  const inputRef = useRef<HTMLInputElement>(null);\n\n  function handleFocus() {\n    inputRef.current?.focus();\n    console.log('Input focused!');\n  }\n\n  return (\n    <div>\n      <input ref={inputRef} placeholder=\"Click the button to focus me\" />\n      <button onClick={handleFocus}>Focus Input</button>\n    </div>\n  );\n}",
         "Click Focus Input to move focus directly to the DOM input using useRef.",
         "In React 19, how do you pass a ref to a custom function component?",
         [("Accept ref directly as a regular prop", True), ("Only via class components", False)],
         "React 19 supports ref directly as a prop."),
        (m3, "3.3 Global State with Context & useReducer", 3, 14,
         ["Render <Context value={...}> in React 19", "Use useReducer for complex state"],
         "React 19 allows <ThemeContext value={theme}> directly instead of <ThemeContext.Provider>.",
         "React 19 simplifies Context by letting you render Context directly.",
         "ThemeDemo.tsx",
         "import { createContext, useContext, useReducer } from 'react';\n\nconst ThemeContext = createContext('dark');\n\nfunction ThemeBadge() {\n  const theme = useContext(ThemeContext);\n  return <p>Active theme from Context: <strong>{theme}</strong></p>;\n}\n\nexport function ThemeDemo() {\n  const [theme, toggleTheme] = useReducer((s: string) => (s === 'dark' ? 'light' : 'dark'), 'dark');\n  return (\n    <ThemeContext.Provider value={theme}>\n      <ThemeBadge />\n      <button onClick={() => toggleTheme()}>Toggle Theme</button>\n    </ThemeContext.Provider>\n  );\n}",
         "Click Toggle Theme to update useReducer and propagate the new value through Context.",
         "In React 19, what shorthand replaces <MyContext.Provider>?",
         [("<MyContext value={...}> directly", True), ("<MyContext.Consumer>", False)],
         "React 19 supports <MyContext value={...}> directly."),
        (m4, "4.1 Building Reusable Custom Hooks", 1, 11,
         ["Extract stateful logic into use* functions"],
         "Custom hooks start with 'use' and compose built-in hooks.",
         "Custom hooks share stateful logic cleanly across components.",
         "useDebounceDemo.tsx",
         "import { useEffect, useState } from 'react';\n\nfunction useDebounce(value: string, delay = 400) {\n  const [debounced, setDebounced] = useState(value);\n  useEffect(() => {\n    const id = setTimeout(() => setDebounced(value), delay);\n    return () => clearTimeout(id);\n  }, [value, delay]);\n  return debounced;\n}\n\nexport function SearchPreview() {\n  const [text, setText] = useState('');\n  const debounced = useDebounce(text, 400);\n  return (\n    <div>\n      <input value={text} onChange={(e) => setText(e.target.value)} placeholder=\"Type quickly...\" />\n      <p>Debounced (400ms): <strong>{debounced || '(empty)'}</strong></p>\n    </div>\n  );\n}",
         "Type quickly in the box—notice the debounced value only updates 400ms after you pause.",
         "What naming convention must every React custom hook follow?",
         [("Start with 'use'", True), ("End with 'Hook'", False)],
         "Custom hooks must start with 'use'."),
        (m4, "4.2 Creating Custom Hooks: useToggle & useLocalStorage", 2, 13,
         ["Create custom hooks returning tuples or objects"],
         "Name your hook useSomething, call built-in hooks at the top level, and return state and helpers.",
         "Creating hooks like useToggle keeps components concise and reusable.",
         "useToggleDemo.tsx",
         "import { useCallback, useState } from 'react';\n\nfunction useToggle(initial = false): [boolean, () => void] {\n  const [on, setOn] = useState(initial);\n  const toggle = useCallback(() => setOn((p) => !p), []);\n  return [on, toggle];\n}\n\nexport function FeatureSwitch() {\n  const [enabled, toggleEnabled] = useToggle(false);\n  return (\n    <div>\n      <p>Notifications: <strong>{enabled ? 'ON' : 'OFF'}</strong></p>\n      <button onClick={toggleEnabled}>Toggle</button>\n    </div>\n  );\n}",
         "Click Toggle to test the custom useToggle hook.",
         "Where must built-in hooks be called inside a custom hook?",
         [("At the top level, never inside loops or conditions", True), ("Inside setTimeout", False)],
         "Hooks must always be called unconditionally at the top level."),
        (m4, "4.3 Context API Deep Dive & Provider Pattern", 3, 12,
         ["Build a typed Context with a custom useAuth() hook"],
         "Wrap useContext in a custom hook that enforces Provider usage.",
         "Pairing Context with a custom hook gives consumers full TypeScript safety.",
         "AuthContextDemo.tsx",
         "import { createContext, useContext, useState } from 'react';\n\nconst AuthCtx = createContext<{ user: string | null; setUser: (u: string | null) => void } | null>(null);\n\nfunction useAuth() {\n  const ctx = useContext(AuthCtx);\n  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');\n  return ctx;\n}\n\nfunction ProfileBar() {\n  const { user, setUser } = useAuth();\n  return (\n    <div>\n      <p>Status: <strong>{user ? `Signed in as ${user}` : 'Guest'}</strong></p>\n      <button onClick={() => setUser(user ? null : 'Alex')}>{user ? 'Sign Out' : 'Sign In as Alex'}</button>\n    </div>\n  );\n}\n\nexport function AuthContextDemo() {\n  const [user, setUser] = useState<string | null>(null);\n  return <AuthCtx.Provider value={{ user, setUser }}><ProfileBar /></AuthCtx.Provider>;\n}",
         "Click Sign In as Alex to update auth state via the custom useAuth() hook.",
         "Why wrap useContext(MyContext) inside a custom hook?",
         [("To enforce Provider usage and clean TypeScript types", True), ("To bypass React rendering", False)],
         "Wrapping useContext enforces Provider usage."),
        (m4, "4.4 React Router & Protected Routes", 4, 12,
         ["Protect routes with Navigate and Outlet"],
         "ProtectedRoute redirects unauthenticated users with <Navigate to='/auth' replace />.",
         "Protected routes improve UX while backend enforces real authorization.",
         "ProtectedRouteDemo.tsx",
         "import { useState } from 'react';\n\nfunction ProtectedRoute({ isAuthenticated, children }: { isAuthenticated: boolean; children: React.ReactNode }) {\n  if (!isAuthenticated) {\n    return <p>Redirected to /auth — please sign in first.</p>;\n  }\n  return <div>{children}</div>;\n}\n\nexport function ProtectedRouteDemo() {\n  const [loggedIn, setLoggedIn] = useState(false);\n  return (\n    <div>\n      <button onClick={() => setLoggedIn((v) => !v)}>{loggedIn ? 'Log Out' : 'Log In'}</button>\n      <ProtectedRoute isAuthenticated={loggedIn}>\n        <p>Welcome to your private Dashboard!</p>\n      </ProtectedRoute>\n    </div>\n  );\n}",
         "Toggle Log In / Log Out to see how ProtectedRoute guards private pages.",
         "What does <Navigate to='/auth' replace /> do in a ProtectedRoute?",
         [("Redirects without adding to browser history", True), ("Deletes the database", False)],
         "replace avoids pushing the protected URL onto history."),
        (m4, "4.5 Redux Toolkit (Slices, Store & Thunks)", 5, 15,
         ["Create typed slices with createSlice and async thunks"],
         "createSlice generates actions and reducers using Immer; createAsyncThunk handles async lifecycles.",
         "Redux Toolkit eliminates Redux boilerplate.",
         "CartSliceDemo.tsx",
         "import { useReducer } from 'react';\n\nfunction cartReducer(state: string[], action: { type: string; payload?: string }) {\n  if (action.type === 'cart/addItem' && action.payload) return [...state, action.payload];\n  if (action.type === 'cart/clear') return [];\n  return state;\n}\n\nexport function CartSliceDemo() {\n  const [items, dispatch] = useReducer(cartReducer, ['React 19 Book']);\n  return (\n    <div>\n      <p>Cart ({items.length}): {items.join(', ') || 'Empty'}</p>\n      <button onClick={() => dispatch({ type: 'cart/addItem', payload: 'TypeScript Guide' })}>Add Item</button>{' '}\n      <button onClick={() => dispatch({ type: 'cart/clear' })}>Clear</button>\n    </div>\n  );\n}",
         "Demonstrates the Redux Toolkit slice reducer & action dispatch pattern live.",
         "Which Redux Toolkit function generates both action creators and a reducer?",
         [("createSlice", True), ("useEffect", False)],
         "createSlice generates actions and reducers together."),
        (m4, "4.6 Redux Middleware & Listener Patterns", 6, 13,
         ["Intercept actions with custom Redux middleware"],
         "Middleware sits between dispatch(action) and reducers for logging, analytics, or side effects.",
         "Middleware intercepts dispatched actions before reducers run.",
         "MiddlewareDemo.tsx",
         "import { useState } from 'react';\n\nexport function MiddlewareDemo() {\n  const [count, setCount] = useState(0);\n\n  function dispatchWithLogger(action: { type: string }) {\n    console.log('[Middleware] Dispatching:', action.type);\n    if (action.type === 'INCREMENT') setCount((c) => c + 1);\n    console.log('[Middleware] Action passed to reducer');\n  }\n\n  return (\n    <div>\n      <p>Count: <strong>{count}</strong></p>\n      <button onClick={() => dispatchWithLogger({ type: 'INCREMENT' })}>Dispatch INCREMENT</button>\n    </div>\n  );\n}",
         "Click Dispatch INCREMENT and watch the middleware logs appear in the Console panel.",
         "In Redux middleware, what does calling next(action) do?",
         [("Forwards the action to the next middleware or reducer", True), ("Cancels the action permanently", False)],
         "next(action) passes the action down the chain."),
        (m4, "4.7 Memoization & React 19 Compiler", 7, 12,
         ["Understand useMemo, useCallback, and the React Compiler"],
         "The React 19 Compiler automatically memoizes pure components and values at build time.",
         "React 19 Compiler optimizes re-renders automatically for pure React code.",
         "FilteredList.tsx",
         "import { useMemo, useState } from 'react';\n\nconst ALL_TOPICS = ['JSX', 'Props', 'useState', 'useEffect', 'useMemo', 'useActionState', 'Suspense'];\n\nexport function FilteredList() {\n  const [query, setQuery] = useState('');\n  const matches = useMemo(\n    () => ALL_TOPICS.filter((item) => item.toLowerCase().includes(query.toLowerCase())),\n    [query],\n  );\n  return (\n    <div>\n      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder=\"Filter topics...\" />\n      <p>{matches.length} matches: {matches.join(', ')}</p>\n    </div>\n  );\n}",
         "useMemo recomputes matches only when query changes.",
         "What does the React 19 Compiler do for pure components?",
         [("Automatically memoizes values and components at build time", True), ("Replaces JSX with SQL", False)],
         "The React 19 Compiler automatically memoizes pure code."),
        (m5, "5.1 Async Actions & useActionState", 1, 14,
         ["Handle async form actions with useActionState"],
         "useActionState wraps an async action and returns [state, formAction, isPending].",
         "useActionState manages pending state and errors automatically for React 19 Actions.",
         "NewsletterForm.tsx",
         "import { useActionState, useState } from 'react';\n\nexport function NewsletterForm() {\n  const [email, setEmail] = useState('');\n  const [message, submitAction, isPending] = useActionState(async (_prev: string | null, val: string) => {\n    await new Promise((r) => setTimeout(r, 400));\n    return val ? `Subscribed ${val}!` : 'Please enter an email.';\n  }, null);\n\n  return (\n    <div>\n      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder=\"you@example.com\" />\n      <button disabled={isPending} onClick={() => submitAction(email)}>\n        {isPending ? 'Saving...' : 'Subscribe'}\n      </button>\n      {message && <p>{message}</p>}\n    </div>\n  );\n}",
         "Click Subscribe to see useActionState manage isPending and the returned message automatically.",
         "What three values does React 19 useActionState return?",
         [("[state, formAction, isPending]", True), ("[data, refetch, cache]", False)],
         "useActionState returns [state, formAction, isPending]."),
        (m5, "5.2 Pending UI with useFormStatus", 2, 10,
         ["Read parent form status with useFormStatus"],
         "useFormStatus from react-dom reads { pending } from an ancestor <form>.",
         "useFormStatus lets child submit buttons read their parent form's pending state.",
         "SubmitButtonDemo.tsx",
         "import { useState } from 'react';\n\nfunction SubmitButton({ pending }: { pending: boolean }) {\n  return <button type=\"submit\" disabled={pending}>{pending ? 'Submitting...' : 'Save Changes'}</button>;\n}\n\nexport function SubmitButtonDemo() {\n  const [pending, setPending] = useState(false);\n  const [saved, setSaved] = useState(false);\n\n  async function handleSubmit(e: React.FormEvent) {\n    e.preventDefault();\n    setPending(true);\n    await new Promise((r) => setTimeout(r, 600));\n    setPending(false);\n    setSaved(true);\n  }\n\n  return (\n    <form onSubmit={handleSubmit}>\n      <SubmitButton pending={pending} />\n      {saved && <p>Saved!</p>}\n    </form>\n  );\n}",
         "Click Save Changes to see the pending submit button state in action.",
         "Where must a component calling useFormStatus be rendered?",
         [("Inside a parent <form> element", True), ("Outside any <form>", False)],
         "useFormStatus reads status from an ancestor <form>."),
        (m5, "5.3 Instant Feedback with useOptimistic", 3, 12,
         ["Show optimistic UI updates during async actions"],
         "useOptimistic shows immediate feedback while an async action runs and reconciles afterward.",
         "useOptimistic makes UI updates feel instant.",
         "LikeButton.tsx",
         "import { useOptimistic, useState } from 'react';\n\nexport function LikeButton() {\n  const [likes, setLikes] = useState(12);\n  const [optimisticLikes, addOptimistic] = useOptimistic(likes, (curr: number) => curr + 1);\n\n  async function handleLike() {\n    addOptimistic(1);\n    await new Promise((r) => setTimeout(r, 500));\n    setLikes((c) => c + 1);\n  }\n\n  return <button onClick={handleLike}>Likes: {optimisticLikes}</button>;\n}",
         "Click Likes—the count updates immediately while the simulated network request runs.",
         "What happens to optimistic state after the async action finishes?",
         [("React reconciles back to the real source state", True), ("It stays permanently out of sync", False)],
         "Optimistic state reconciles back to source state."),
        (m6, "6.1 Reading Promises & Context with use()", 1, 12,
         ["Unwrap Promises and Context with use()"],
         "React 19 use() can be called conditionally to unwrap a Promise or read Context.",
         "The use() API can read Promises inside Suspense and Context even inside conditionals.",
         "UseContextDemo.tsx",
         "import { createContext, use, useState } from 'react';\n\nconst RoleCtx = createContext('React 19 Learner');\n\nfunction ConditionalReader({ show }: { show: boolean }) {\n  if (!show) return <p>Hidden (click Show to read Context conditionally with use())</p>;\n  const role = use(RoleCtx);\n  return <p>Role read via use(): <strong>{role}</strong></p>;\n}\n\nexport function UseContextDemo() {\n  const [show, setShow] = useState(true);\n  return (\n    <RoleCtx.Provider value=\"React 19 Pro\">\n      <button onClick={() => setShow((v) => !v)}>{show ? 'Hide' : 'Show'}</button>\n      <ConditionalReader show={show} />\n    </RoleCtx.Provider>\n  );\n}",
         "Unlike useContext, React 19's use() can be called after an early return / inside a condition.",
         "How does React 19 use() differ from traditional hooks?",
         [("It can be called conditionally and unwrap Promises", True), ("It only works in class components", False)],
         "use() can be called conditionally and unwraps Promises."),
        (m6, "6.2 Suspense, Error Boundaries & useTransition", 2, 14,
         ["Coordinate async loading with Suspense and useTransition"],
         "Suspense shows fallbacks while async UI loads; useTransition keeps input responsive.",
         "Transitions keep your React 19 UI responsive during non-urgent updates.",
         "TabSwitcher.tsx",
         "import { useState, useTransition } from 'react';\n\nexport function TabSwitcher() {\n  const [tab, setTab] = useState('Home');\n  const [isPending, startTransition] = useTransition();\n\n  function selectTab(next: string) {\n    startTransition(() => setTab(next));\n  }\n\n  return (\n    <div>\n      <button onClick={() => selectTab('Home')}>Home</button>{' '}\n      <button onClick={() => selectTab('Analytics')}>Analytics</button>\n      <p>{isPending ? 'Loading...' : `Active tab: ${tab}`}</p>\n    </div>\n  );\n}",
         "Click Home / Analytics to see startTransition switch tabs smoothly.",
         "What is the benefit of wrapping a state update in startTransition?",
         [("The UI stays responsive without blocking urgent input", True), ("It skips rendering", False)],
         "Transitions keep the UI responsive."),
        (m6, "6.3 Server Components, Server Actions & Metadata", 3, 15,
         ["Understand RSC, 'use client', 'use server', and document metadata"],
         "Server Components run on the server, 'use client' marks interactive components, and <title>/<meta> work natively in React 19.",
         "React 19 supports Server Components, Server Actions, and native document metadata tags.",
         "CoursePageRSC.tsx",
         "export function CoursePage({ title }: { title: string }) {\n  return (\n    <article>\n      <h3>{title}</h3>\n      <p>Server Components render with zero client JS, and React 19 hoists &lt;title&gt; &amp; &lt;meta&gt; automatically.</p>\n    </article>\n  );\n}",
         "In a React 19 RSC framework like Next.js, this component runs on the server.",
         "Which directive marks a component that uses client-side hooks like useState?",
         [("'use client'", True), ("'use server'", False)],
         "'use client' marks interactive client components."),
        (m6, "6.4 TanStack Query & Server-State Caching", 4, 13,
         ["Cache server state with useQuery and invalidate on mutation"],
         "TanStack Query manages async server state, caching, retries, and invalidation.",
         "TanStack Query handles loading, error, caching, and invalidation automatically.",
         "CoursesQueryDemo.tsx",
         "import { useState } from 'react';\n\nexport function CoursesQueryDemo() {\n  const [status, setStatus] = useState('idle');\n  const [courses, setCourses] = useState<string[]>(['React 19 Mastery']);\n\n  async function refetch() {\n    setStatus('fetching...');\n    await new Promise((r) => setTimeout(r, 400));\n    setCourses(['React 19 Mastery', 'TypeScript Deep Dive']);\n    setStatus('fresh (cached)');\n  }\n\n  return (\n    <div>\n      <p>Cache status: <strong>{status}</strong></p>\n      <p>Courses: {courses.join(', ')}</p>\n      <button onClick={refetch}>Invalidate & Refetch</button>\n    </div>\n  );\n}",
         "Click Invalidate & Refetch to simulate TanStack Query cache invalidation.",
         "What should you call after a mutation succeeds so stale queries refetch?",
         [("queryClient.invalidateQueries(...)", True), ("window.location.reload()", False)],
         "invalidateQueries marks cached queries stale so they refetch."),
        (m6, "6.5 Testing React 19 Components & Hooks", 5, 14,
         ["Test components with Vitest and Testing Library"],
         "Query elements by accessible role (getByRole) and verify behavior from the user perspective.",
         "Testing by accessible roles verifies both behavior and accessibility.",
         "TestableCounter.tsx",
         "import { useState } from 'react';\n\nexport function TestableCounter() {\n  const [count, setCount] = useState(0);\n  return (\n    <div>\n      <button aria-label=\"Increment counter\" onClick={() => setCount((c) => c + 1)}>\n        Clicked {count} times\n      </button>\n      <p>Accessible role: <code>button</code></p>\n    </div>\n  );\n}",
         "In Vitest + Testing Library, screen.getByRole('button') finds this button by its accessible role.",
         "Which Testing Library query is preferred because it checks accessibility?",
         [("getByRole", True), ("document.querySelector", False)],
         "getByRole tests components using accessible ARIA roles."),
    ]

    for spec in lessons_spec:
        _add_lesson(db, *spec)

    seed_angular_course(db, admin.id)
    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed_database(session)
        print("Seeded React 19 curriculum successfully.")
