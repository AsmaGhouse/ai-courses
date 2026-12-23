import type {
  AuthResponse,
  CourseDetail,
  CourseProgress,
  CourseSummary,
  Enrollment,
  LessonDetail,
  QuizAttemptResponse,
  TutorAskResponse,
  User,
} from '../types/api';
import {
  ANGULAR_ANSWER_KEYS,
  ANGULAR_COURSE_DETAIL,
  ANGULAR_LESSONS,
} from './angularCourseData';

const STORAGE_KEY = 'novacode_demo_state_v1';

interface DemoQuizAnswerKey {
  [questionId: string]: { correctOptionIds: string[]; explanation: string };
}

interface DemoState {
  user: User | null;
  enrollments: Enrollment[];
  completedLessons: Record<string, string[]>;
  attempts: Record<string, { quizId: string; attemptNumber: number }>;
  customCourses: CourseDetail[];
}

const SEED_COURSES: CourseDetail[] = [
  {
    id: 'course-react-101',
    slug: 'react-19-interactive-mastery',
    title: 'React 19 Interactive Mastery',
    description:
      'Complete React 19 curriculum from JSX, props, and state to hooks, Context, useActionState, useOptimistic, use(), Suspense, and Server Components.',
    topics: ['React 19', 'TypeScript', 'Hooks', 'Actions', 'RSC'],
    status: 'published',
    levels: [
      {
        id: 'lvl-react-complete',
        name: 'Complete React 19 Path (End-to-End)',
        sequence: 1,
        is_default: true,
        required_score: 75,
        modules: [
          {
            id: 'mod-react-1',
            title: 'Module 1: Components, JSX & Rendering',
            sequence: 1,
            lessons: [
              { id: 'les-react-1', title: '1.1 Your First React Component & JSX', sequence: 1, estimated_minutes: 8 },
              { id: 'les-react-1b', title: '1.2 Props, Children & Conditional Rendering', sequence: 2, estimated_minutes: 9 },
              { id: 'les-react-1c', title: '1.3 Lists, Keys & Event Handling', sequence: 3, estimated_minutes: 10 },
            ],
          },
          {
            id: 'mod-react-2',
            title: 'Module 2: State & Interactivity',
            sequence: 2,
            lessons: [
              { id: 'les-react-2', title: '2.1 Interactive State with useState', sequence: 1, estimated_minutes: 10 },
              { id: 'les-react-2b', title: '2.2 Controlled Forms & Lifting State Up', sequence: 2, estimated_minutes: 12 },
            ],
          },
          {
            id: 'mod-react-3',
            title: 'Module 3: Effects, Refs & Context',
            sequence: 3,
            lessons: [
              { id: 'les-react-3', title: '3.1 Side Effects & Cleanup with useEffect', sequence: 1, estimated_minutes: 12 },
              { id: 'les-react-3b', title: '3.2 Refs & React 19 ref-as-a-Prop', sequence: 2, estimated_minutes: 10 },
              { id: 'les-react-3c', title: '3.3 Global State with Context & useReducer', sequence: 3, estimated_minutes: 14 },
            ],
          },
          {
            id: 'mod-react-4',
            title: 'Module 4: Custom Hooks, Routing, Redux & Performance',
            sequence: 4,
            lessons: [
              { id: 'les-react-4', title: '4.1 Building Reusable Custom Hooks', sequence: 1, estimated_minutes: 11 },
              { id: 'les-react-4g', title: '4.2 Creating Custom Hooks: useToggle & useLocalStorage', sequence: 2, estimated_minutes: 13 },
              { id: 'les-react-4c', title: '4.3 Context API Deep Dive & Provider Pattern', sequence: 3, estimated_minutes: 12 },
              { id: 'les-react-4d', title: '4.4 React Router & Protected Routes', sequence: 4, estimated_minutes: 12 },
              { id: 'les-react-4e', title: '4.5 Redux Toolkit (Slices, Store & Thunks)', sequence: 5, estimated_minutes: 15 },
              { id: 'les-react-4f', title: '4.6 Redux Middleware & Listener Patterns', sequence: 6, estimated_minutes: 13 },
              { id: 'les-react-4b', title: '4.7 Memoization & React 19 Compiler', sequence: 7, estimated_minutes: 12 },
            ],
          },
          {
            id: 'mod-react-5',
            title: 'Module 5: React 19 Actions & Optimistic UI',
            sequence: 5,
            lessons: [
              { id: 'les-react-5', title: '5.1 Async Actions & useActionState', sequence: 1, estimated_minutes: 14 },
              { id: 'les-react-5b', title: '5.2 Pending UI with useFormStatus', sequence: 2, estimated_minutes: 10 },
              { id: 'les-react-5c', title: '5.3 Instant Feedback with useOptimistic', sequence: 3, estimated_minutes: 12 },
            ],
          },
          {
            id: 'mod-react-6',
            title: 'Module 6: use(), Suspense, Server Components & Testing',
            sequence: 6,
            lessons: [
              { id: 'les-react-6', title: '6.1 Reading Promises & Context with use()', sequence: 1, estimated_minutes: 12 },
              { id: 'les-react-6b', title: '6.2 Suspense, Error Boundaries & useTransition', sequence: 2, estimated_minutes: 14 },
              { id: 'les-react-6c', title: '6.3 Server Components, Server Actions & Metadata', sequence: 3, estimated_minutes: 15 },
              { id: 'les-react-6d', title: '6.4 TanStack Query & Server-State Caching', sequence: 4, estimated_minutes: 13 },
              { id: 'les-react-6e', title: '6.5 Testing React 19 Components & Hooks', sequence: 5, estimated_minutes: 14 },
            ],
          },
        ],
      },
    ],
  },
  ANGULAR_COURSE_DETAIL,
];

function makeLesson(
  id: string,
  moduleId: string,
  title: string,
  sequence: number,
  minutes: number,
  objectives: string[],
  content: string,
  transcript: string,
  codeTitle: string,
  code: string,
  codeExpl: string,
  quizId: string,
  qId: string,
  qPrompt: string,
  options: Array<{ id: string; text: string }>,
): LessonDetail {
  return {
    id,
    module_id: moduleId,
    title,
    sequence,
    estimated_minutes: minutes,
    objectives,
    content_markdown: content,
    transcript,
    code_examples: [
      { id: `code-${id}`, title: codeTitle, language: 'tsx', sequence: 1, source_code: code, explanation: codeExpl },
    ],
    quiz: {
      id: quizId,
      passing_score: 70,
      attempt_limit: 5,
      questions: [{ id: qId, type: 'single_choice', prompt: qPrompt, points: 1, sequence: 1, options }],
    },
  };
}

const SEED_LESSONS: Record<string, LessonDetail> = {
  'les-react-1': makeLesson(
    'les-react-1',
    'mod-react-1',
    '1.1 Your First React Component & JSX',
    1,
    8,
    ['Understand React function components', 'Write valid JSX with curly-brace expressions'],
    'React apps are built from reusable **components**—functions that return UI.\n\nInside **JSX**, curly braces `{}` let you embed any JavaScript or TypeScript expression.',
    'Welcome to React 19! A component is a TypeScript function returning JSX. Wrap dynamic values in curly braces to render them.',
    'GreetingCard.tsx',
    `type GreetingProps = { name: string; streak: number };\n\nexport function GreetingCard({ name, streak }: GreetingProps) {\n  return (\n    <div className="rounded-xl border p-4">\n      <h2>Hello, {name}!</h2>\n      <p>Streak: {streak} days</p>\n    </div>\n  );\n}`,
    'Curly braces {name} and {streak} evaluate expressions inside JSX.',
    'quiz-r1',
    'q-r1',
    'Which syntax embeds a JavaScript expression inside JSX?',
    [
      { id: 'o-r1-a', text: 'Curly braces { expression }' },
      { id: 'o-r1-b', text: 'Square brackets [ expression ]' },
      { id: 'o-r1-c', text: 'Double quotes "expression"' },
    ],
  ),
  'les-react-1b': makeLesson(
    'les-react-1b',
    'mod-react-1',
    '1.2 Props, Children & Conditional Rendering',
    2,
    9,
    ['Compose components using children', 'Render UI conditionally with ternary and && operators'],
    'Use the special `children` prop to wrap arbitrary nested JSX. Use ternary (`cond ? A : B`) or `&&` for conditional rendering.',
    'Props let parents customize children, while the children prop makes wrapper components like Cards and Modals reusable.',
    'AlertBanner.tsx',
    `import type { ReactNode } from 'react';\n\nexport function AlertBanner({ visible, children }: { visible: boolean; children: ReactNode }) {\n  if (!visible) return null;\n  return <div role="alert" className="rounded-lg bg-amber-500/15 p-3">{children}</div>;\n}`,
    'Returning null renders nothing cleanly.',
    'quiz-r1b',
    'q-r1b',
    'What should a component return when it needs to render nothing?',
    [
      { id: 'o-r1b-a', text: 'null' },
      { id: 'o-r1b-b', text: 'throw new Error()' },
    ],
  ),
  'les-react-1c': makeLesson(
    'les-react-1c',
    'mod-react-1',
    '1.3 Lists, Keys & Event Handling',
    3,
    10,
    ['Render arrays with .map()', 'Assign stable unique key props', 'Handle click events cleanly'],
    'Transform arrays into JSX with `.map()`. Always give each list item a stable `key` (such as an ID, not the array index when items can reorder).',
    'When rendering lists in React, stable keys help React track which items changed, were added, or were removed.',
    'TopicList.tsx',
    `export function TopicList({ items, onSelect }: { items: { id: string; label: string }[]; onSelect: (id: string) => void }) {\n  return (\n    <ul>\n      {items.map((item) => (\n        <li key={item.id}>\n          <button onClick={() => onSelect(item.id)}>{item.label}</button>\n        </li>\n      ))}\n    </ul>\n  );\n}`,
    'key={item.id} gives React a stable identity for each row.',
    'quiz-r1c',
    'q-r1c',
    'Why does React require a unique key prop on list items?',
    [
      { id: 'o-r1c-a', text: 'To efficiently match and update items across re-renders' },
      { id: 'o-r1c-b', text: 'To automatically sort the array alphabetically' },
    ],
  ),
  'les-react-2': makeLesson(
    'les-react-2',
    'mod-react-2',
    '2.1 Interactive State with useState',
    1,
    10,
    ['Initialize state with useState', 'Use functional updates for state transitions'],
    'Props are read-only inputs, while **state** is managed inside the component. Calling the setter schedules a re-render.',
    'With useState, React remembers values across renders and updates the UI whenever you call the setter function.',
    'CounterButton.tsx',
    `import { useState } from 'react';\n\nexport function CounterButton() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount((c) => c + 1)}>Clicked {count} times</button>;\n}`,
    'Functional updates (c => c + 1) always use the latest state.',
    'quiz-r2',
    'q-r2',
    'What happens when you call the setter function from useState?',
    [
      { id: 'o-r2-a', text: 'React updates state and schedules a re-render' },
      { id: 'o-r2-b', text: 'The browser reloads the entire page' },
    ],
  ),
  'les-react-2b': makeLesson(
    'les-react-2b',
    'mod-react-2',
    '2.2 Controlled Forms & Lifting State Up',
    2,
    12,
    ['Bind inputs to React state', 'Share state between sibling components by lifting it up'],
    'A **controlled input** gets its `value` from state and updates via `onChange`. When two components need the same state, lift it to their closest common parent.',
    'Controlled inputs keep your form data synchronized with React state, making validation and submission predictable.',
    'SearchBox.tsx',
    `export function SearchBox({ query, onQueryChange }: { query: string; onQueryChange: (v: string) => void }) {\n  return <input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder="Search..." />;\n}`,
    'Lifting query state to the parent lets both SearchBox and ResultsList share it.',
    'quiz-r2b',
    'q-r2b',
    'How do two sibling components share and update the same state?',
    [
      { id: 'o-r2b-a', text: 'Lift the state up to their closest common parent component' },
      { id: 'o-r2b-b', text: 'Duplicate useState independently in each sibling' },
    ],
  ),
  'les-react-3': makeLesson(
    'les-react-3',
    'mod-react-3',
    '3.1 Side Effects & Cleanup with useEffect',
    1,
    12,
    ['Synchronize with external systems', 'Return cleanup functions to prevent leaks'],
    '`useEffect` runs after render to sync with external APIs, timers, or subscriptions. Return a cleanup function to unsubscribe or clear timers.',
    'Always specify accurate dependencies in useEffect and return a cleanup function whenever you set up a timer or listener.',
    'WindowWidth.tsx',
    `import { useEffect, useState } from 'react';\n\nexport function WindowWidth() {\n  const [width, setWidth] = useState(window.innerWidth);\n  useEffect(() => {\n    const onResize = () => setWidth(window.innerWidth);\n    window.addEventListener('resize', onResize);\n    return () => window.removeEventListener('resize', onResize);\n  }, []);\n  return <p>Width: {width}px</p>;\n}`,
    'The cleanup function removes the event listener on unmount.',
    'quiz-r3',
    'q-r3',
    'When does the cleanup function returned from useEffect run?',
    [
      { id: 'o-r3-a', text: 'Before the effect re-runs and when the component unmounts' },
      { id: 'o-r3-b', text: 'Only when the user clicks a button' },
    ],
  ),
  'les-react-3b': makeLesson(
    'les-react-3b',
    'mod-react-3',
    '3.2 Refs & React 19 ref-as-a-Prop',
    2,
    10,
    ['Store mutable values without re-rendering', 'Pass ref directly as a prop in React 19 (no forwardRef needed)'],
    'In **React 19**, function components accept `ref` directly as a regular prop—`forwardRef` is no longer required! Refs also hold mutable values across renders without triggering re-renders.',
    'Great news in React 19: you can pass ref directly as a normal prop to custom components without wrapping them in forwardRef.',
    'CustomInput.tsx',
    `import { useRef, type Ref } from 'react';\n\nfunction CustomInput({ ref }: { ref?: Ref<HTMLInputElement> }) {\n  return <input ref={ref} className="rounded border px-3 py-2" />;\n}\n\nexport function FocusForm() {\n  const inputRef = useRef<HTMLInputElement>(null);\n  return (\n    <div>\n      <CustomInput ref={inputRef} />\n      <button onClick={() => inputRef.current?.focus()}>Focus</button>\n    </div>\n  );\n}`,
    'React 19 passes ref directly as a prop to CustomInput.',
    'quiz-r3b',
    'q-r3b',
    'In React 19, how do you pass a ref to a custom function component?',
    [
      { id: 'o-r3b-a', text: 'Accept ref directly as a regular prop' },
      { id: 'o-r3b-b', text: 'It is impossible without class components' },
    ],
  ),
  'les-react-3c': makeLesson(
    'les-react-3c',
    'mod-react-3',
    '3.3 Global State with Context & useReducer',
    3,
    14,
    ['Provide values deeply with React 19 <Context>', 'Manage complex state transitions with useReducer'],
    'In **React 19**, you can render `<ThemeContext value={theme}>` directly instead of `<ThemeContext.Provider>`. Pair Context with `useReducer` for structured state updates.',
    'React 19 simplifies Context: render Context directly as a component without .Provider, and pair it with useReducer for clean state logic.',
    'ThemeProvider.tsx',
    `import { createContext, useReducer, type ReactNode } from 'react';\n\nexport const ThemeContext = createContext<'dark' | 'light'>('dark');\n\nexport function ThemeProvider({ children }: { children: ReactNode }) {\n  const [theme] = useReducer((s: 'dark' | 'light') => (s === 'dark' ? 'light' : 'dark'), 'dark');\n  return <ThemeContext value={theme}>{children}</ThemeContext>;\n}`,
    'React 19 allows <ThemeContext value={theme}> directly.',
    'quiz-r3c',
    'q-r3c',
    'In React 19, what shorthand can replace <MyContext.Provider>?',
    [
      { id: 'o-r3c-a', text: '<MyContext value={...}> directly' },
      { id: 'o-r3c-b', text: '<MyContext.Consumer>' },
    ],
  ),
  'les-react-4': makeLesson(
    'les-react-4',
    'mod-react-4',
    '4.1 Building Reusable Custom Hooks',
    1,
    11,
    ['Extract stateful logic into use* functions', 'Follow the Rules of Hooks'],
    'A **custom hook** is a function starting with `use` that composes built-in hooks like `useState` and `useEffect` so multiple components can reuse logic.',
    'Custom hooks let you share stateful behavior cleanly across components without duplicating effect or state code.',
    'useDebounceDemo.tsx',
    `import { useEffect, useState } from 'react';\n\nfunction useDebounce<T>(value: T, delayMs = 300): T {\n  const [debounced, setDebounced] = useState(value);\n  useEffect(() => {\n    const id = setTimeout(() => setDebounced(value), delayMs);\n    return () => clearTimeout(id);\n  }, [value, delayMs]);\n  return debounced;\n}\n\nexport function SearchPreview() {\n  const [text, setText] = useState('');\n  const debouncedText = useDebounce(text, 400);\n  return (\n    <div>\n      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type here..." />\n      <p>Debounced value: {debouncedText}</p>\n    </div>\n  );\n}`,
    'useDebounce delays rapid updates like search typing; try typing in the Live Preview!',
    'quiz-r4',
    'q-r4',
    'What naming convention must every React custom hook follow?',
    [
      { id: 'o-r4-a', text: 'Start with "use" (e.g. useDebounce)' },
      { id: 'o-r4-b', text: 'End with "Hook" (e.g. debounceHook)' },
    ],
  ),
  'les-react-4g': makeLesson(
    'les-react-4g',
    'mod-react-4',
    '4.2 Creating Custom Hooks: useToggle & useLocalStorage',
    2,
    13,
    ['Create custom hooks that return tuples or objects', 'Persist state in localStorage with a reusable useLocalStorage hook'],
    'When creating a custom hook:\n1. Name it `useSomething`.\n2. Accept parameters (like `initialValue` or `storageKey`).\n3. Call React hooks (`useState`, `useEffect`) at the top level.\n4. Return the state and helper functions (like `[value, toggle]` or `[stored, setStored]`).',
    'Creating your own hooks like useToggle and useLocalStorage keeps components tiny and lets you test business logic independently.',
    'useToggleDemo.tsx',
    `import { useCallback, useState } from 'react';\n\nfunction useToggle(initial = false): [boolean, () => void] {\n  const [on, setOn] = useState(initial);\n  const toggle = useCallback(() => setOn((prev) => !prev), []);\n  return [on, toggle];\n}\n\nexport function FeatureSwitch() {\n  const [enabled, toggleEnabled] = useToggle(false);\n  return (\n    <div>\n      <p>Notifications: {enabled ? 'ON' : 'OFF'}</p>\n      <button onClick={toggleEnabled}>Toggle</button>\n    </div>\n  );\n}`,
    'Try creating your own useCounter hook in the editor above and rendering it in FeatureSwitch!',
    'quiz-r4g',
    'q-r4g',
    'Where must built-in hooks (like useState) be called inside a custom hook?',
    [
      { id: 'o-r4g-a', text: 'At the top level, never inside loops or conditions' },
      { id: 'o-r4g-b', text: 'Inside a setTimeout callback' },
    ],
  ),
  'les-react-4b': makeLesson(
    'les-react-4b',
    'mod-react-4',
    '4.6 Memoization & React 19 Compiler',
    6,
    12,
    ['Understand useMemo and useCallback', 'Learn how the React Compiler automates memoization'],
    '`useMemo` caches expensive calculations and `useCallback` stabilizes function references. The **React 19 Compiler** automatically memoizes pure components and values at build time!',
    'While useMemo and useCallback remain available, the React 19 Compiler can automatically optimize re-renders for pure React code.',
    'FilteredList.tsx',
    `import { useMemo } from 'react';\n\nexport function FilteredList({ items, query }: { items: string[]; query: string }) {\n  const matches = useMemo(\n    () => items.filter((item) => item.toLowerCase().includes(query.toLowerCase())),\n    [items, query],\n  );\n  return <p>{matches.length} matches</p>;\n}`,
    'useMemo recomputes only when items or query changes.',
    'quiz-r4b',
    'q-r4b',
    'What does the React 19 Compiler do for pure components?',
    [
      { id: 'o-r4b-a', text: 'Automatically memoizes values and components at build time' },
      { id: 'o-r4b-b', text: 'Replaces JSX with SQL queries' },
    ],
  ),
  'les-react-4c': makeLesson(
    'les-react-4c',
    'mod-react-4',
    '4.2 Context API Deep Dive & Provider Pattern',
    2,
    12,
    ['Build a typed Context with a custom useAuth() hook', 'Avoid prop drilling across deep component trees'],
    'The **Context API** shares data (like auth, theme, or locale) across the component tree without prop drilling. Wrap `useContext` in a custom hook that throws a helpful error if used outside its Provider.',
    'A great React pattern is pairing Context with a custom hook like useAuth() so consumers get full TypeScript safety.',
    'AuthContext.tsx',
    `import { createContext, useContext, useState, type ReactNode } from 'react';\n\nconst AuthCtx = createContext<{ user: string | null; login: (u: string) => void } | null>(null);\n\nexport function AuthProvider({ children }: { children: ReactNode }) {\n  const [user, setUser] = useState<string | null>(null);\n  return <AuthCtx value={{ user, login: setUser }}>{children}</AuthCtx>;\n}\n\nexport function useAuth() {\n  const ctx = useContext(AuthCtx);\n  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');\n  return ctx;\n}`,
    'Throwing when ctx is null guarantees non-nullable types for consumers.',
    'quiz-r4c',
    'q-r4c',
    'Why wrap useContext(MyContext) inside a custom hook?',
    [
      { id: 'o-r4c-a', text: 'To enforce Provider usage and provide clean TypeScript types' },
      { id: 'o-r4c-b', text: 'To bypass React rendering' },
    ],
  ),
  'les-react-4d': makeLesson(
    'les-react-4d',
    'mod-react-4',
    '4.3 React Router & Protected Routes',
    3,
    12,
    ['Protect authenticated pages with a ProtectedRoute wrapper', 'Enforce role-based guards while keeping backend authorization as the source of truth'],
    'In **React Router**, a `ProtectedRoute` checks auth state and redirects unauthenticated users with `<Navigate to="/auth" replace />`, or renders `<Outlet />` when allowed. Remember: route guards improve UX, while the backend always enforces real security.',
    'Protected routes redirect guests to login automatically while keeping authorized learners on their dashboard.',
    'ProtectedRoute.tsx',
    `import { Navigate, Outlet } from 'react-router-dom';\n\nexport function ProtectedRoute({ isAuthenticated }: { isAuthenticated: boolean }) {\n  if (!isAuthenticated) {\n    return <Navigate to="/auth" replace />;\n  }\n  return <Outlet />;\n}`,
    'Outlet renders nested child routes when authenticated.',
    'quiz-r4d',
    'q-r4d',
    'What does <Navigate to="/auth" replace /> do in a ProtectedRoute?',
    [
      { id: 'o-r4d-a', text: 'Redirects unauthenticated users without adding to browser history' },
      { id: 'o-r4d-b', text: 'Deletes the user database' },
    ],
  ),
  'les-react-4e': makeLesson(
    'les-react-4e',
    'mod-react-4',
    '4.4 Redux Toolkit (Slices, Store & Thunks)',
    4,
    15,
    ['Create typed slices with createSlice', 'Configure a Redux store and async createAsyncThunk'],
    '**Redux Toolkit (RTK)** is the standard way to write Redux. `createSlice` generates actions and reducers (using Immer for safe immutable updates), and `createAsyncThunk` handles async API lifecycles (`pending`, `fulfilled`, `rejected`).',
    'Redux Toolkit eliminates boilerplate: createSlice gives you actions and reducers together, and Immer lets you write clean state updates.',
    'cartSlice.ts',
    `import { createSlice, type PayloadAction } from '@reduxjs/toolkit';\n\nconst cartSlice = createSlice({\n  name: 'cart',\n  initialState: { items: [] as string[] },\n  reducers: {\n    addItem(state, action: PayloadAction<string>) {\n      state.items.push(action.payload);\n    },\n  },\n});\n\nexport const { addItem } = cartSlice.actions;\nexport default cartSlice.reducer;`,
    'Immer lets you call state.items.push safely inside createSlice.',
    'quiz-r4e',
    'q-r4e',
    'Which Redux Toolkit function generates both action creators and a reducer?',
    [
      { id: 'o-r4e-a', text: 'createSlice' },
      { id: 'o-r4e-b', text: 'useEffect' },
    ],
  ),
  'les-react-4f': makeLesson(
    'les-react-4f',
    'mod-react-4',
    '4.5 Redux Middleware & Listener Patterns',
    5,
    13,
    ['Understand how Redux middleware intercepts dispatched actions', 'Use custom middleware or createListenerMiddleware for logging and side effects'],
    '**Middleware** sits between `dispatch(action)` and the reducer. In Redux Toolkit, you can write custom `(store) => (next) => (action) => ...` middleware or use `createListenerMiddleware` for reactive side effects like analytics, logging, or token refresh.',
    'Middleware lets you intercept actions before they reach reducers—ideal for logging, auth checks, and reactive side effects.',
    'loggerMiddleware.ts',
    `import type { Middleware } from '@reduxjs/toolkit';\n\nexport const loggerMiddleware: Middleware = (storeAPI) => (next) => (action) => {\n  console.log('Dispatching:', action);\n  const result = next(action);\n  console.log('Next state:', storeAPI.getState());\n  return result;\n};`,
    'Calling next(action) passes the action to the next middleware or reducer.',
    'quiz-r4f',
    'q-r4f',
    'In Redux middleware, what does calling next(action) do?',
    [
      { id: 'o-r4f-a', text: 'Forwards the action to the next middleware or reducer' },
      { id: 'o-r4f-b', text: 'Cancels the action permanently' },
    ],
  ),
  'les-react-5': makeLesson(
    'les-react-5',
    'mod-react-5',
    '5.1 Async Actions & useActionState',
    1,
    14,
    ['Handle async form submissions with React 19 Actions', 'Track pending state and errors with useActionState'],
    'React 19 introduces **useActionState**, which wraps an async action function and returns `[state, formAction, isPending]`—eliminating manual loading/error boilerplate.',
    'useActionState is one of the biggest React 19 upgrades! Pass it an async action and initial state, and it manages pending status and returned errors automatically.',
    'NewsletterForm.tsx',
    `import { useActionState } from 'react';\n\nasync function subscribe(_prev: string | null, formData: FormData) {\n  const email = formData.get('email');\n  return email ? \`Subscribed \${email}!\` : 'Email is required';\n}\n\nexport function NewsletterForm() {\n  const [message, formAction, isPending] = useActionState(subscribe, null);\n  return (\n    <form action={formAction}>\n      <input name="email" type="email" />\n      <button disabled={isPending}>{isPending ? 'Saving...' : 'Subscribe'}</button>\n      {message && <p>{message}</p>}\n    </form>\n  );\n}`,
    'Passing formAction to <form action={formAction}> integrates directly with React 19 Actions.',
    'quiz-r5',
    'q-r5',
    'What three values does React 19 useActionState return?',
    [
      { id: 'o-r5-a', text: '[state, formAction, isPending]' },
      { id: 'o-r5-b', text: '[data, refetch, cache]' },
    ],
  ),
  'les-react-5b': makeLesson(
    'les-react-5b',
    'mod-react-5',
    '5.2 Pending UI with useFormStatus',
    2,
    10,
    ['Read parent form submission status from child components using useFormStatus'],
    '`useFormStatus` from `react-dom` lets a reusable SubmitButton read `{ pending }` from its parent `<form>` without prop drilling.',
    'useFormStatus lets any child button inside a form know whether that form is currently submitting.',
    'SubmitButton.tsx',
    `import { useFormStatus } from 'react-dom';\n\nexport function SubmitButton() {\n  const { pending } = useFormStatus();\n  return (\n    <button type="submit" disabled={pending}>\n      {pending ? 'Submitting...' : 'Save Changes'}\n    </button>\n  );\n}`,
    'SubmitButton must be rendered inside a <form> to read its status.',
    'quiz-r5b',
    'q-r5b',
    'Where must a component calling useFormStatus be rendered?',
    [
      { id: 'o-r5b-a', text: 'Inside a parent <form> element' },
      { id: 'o-r5b-b', text: 'Outside any <form> element' },
    ],
  ),
  'les-react-5c': makeLesson(
    'les-react-5c',
    'mod-react-5',
    '5.3 Instant Feedback with useOptimistic',
    3,
    12,
    ['Show immediate optimistic UI updates while an async action runs'],
    '`useOptimistic` lets you immediately show the expected result (like a liked post or new comment) while an async request is in flight, automatically reverting if it fails.',
    'useOptimistic makes your app feel instant by updating the UI immediately during an async action and reconciling once the server responds.',
    'LikeButton.tsx',
    `import { useOptimistic } from 'react';\n\nexport function LikeButton({ likes, onLike }: { likes: number; onLike: () => Promise<void> }) {\n  const [optimisticLikes, addOptimistic] = useOptimistic(likes, (curr) => curr + 1);\n\n  async function handleClick() {\n    addOptimistic(undefined);\n    await onLike();\n  }\n\n  return <button onClick={handleClick}>Likes: {optimisticLikes}</button>;\n}`,
    'optimisticLikes increments immediately on click and syncs with likes after onLike finishes.',
    'quiz-r5c',
    'q-r5c',
    'What happens to optimistic state if the async action finishes or errors?',
    [
      { id: 'o-r5c-a', text: 'React reconciles back to the real source state' },
      { id: 'o-r5c-b', text: 'The optimistic state stays permanently out of sync' },
    ],
  ),
  'les-react-6': makeLesson(
    'les-react-6',
    'mod-react-6',
    '6.1 Reading Promises & Context with use()',
    1,
    12,
    ['Unwrap promises inside render with Suspense using use()', 'Read Context conditionally with use()'],
    'React 19 introduces the `use()` API. Unlike hooks, `use(resource)` can be called inside conditionals and loops to read a **Promise** (suspending until resolved) or a **Context**.',
    'The new use() API in React 19 can read both Promises and Context, and unlike traditional hooks, you can even call it inside an if statement!',
    'UserProfile.tsx',
    `import { use } from 'react';\n\nexport function UserProfile({ userPromise }: { userPromise: Promise<{ name: string }> }) {\n  const user = use(userPromise);\n  return <h3>Profile: {user.name}</h3>;\n}`,
    'Wrap UserProfile in <Suspense fallback={...}> while userPromise resolves.',
    'quiz-r6',
    'q-r6',
    'How does React 19 use() differ from traditional hooks like useContext?',
    [
      { id: 'o-r6-a', text: 'use() can be called conditionally and can unwrap Promises' },
      { id: 'o-r6-b', text: 'use() can only be called in class components' },
    ],
  ),
  'les-react-6b': makeLesson(
    'les-react-6b',
    'mod-react-6',
    '6.2 Suspense, Error Boundaries & useTransition',
    2,
    14,
    ['Coordinate loading fallbacks with <Suspense>', 'Keep UI responsive during non-urgent updates with useTransition'],
    '`<Suspense>` displays a fallback while async children load, Error Boundaries catch render/async errors, and `useTransition` marks state updates as non-blocking (supporting async functions in React 19!).',
    'Combining Suspense, Error Boundaries, and async useTransition keeps your React 19 interface smooth even during heavy updates.',
    'TabSwitcher.tsx',
    `import { useState, useTransition } from 'react';\n\nexport function TabSwitcher() {\n  const [tab, setTab] = useState('home');\n  const [isPending, startTransition] = useTransition();\n\n  return (\n    <button onClick={() => startTransition(() => setTab('analytics'))}>\n      {isPending ? 'Loading...' : \`Tab: \${tab}\`}\n    </button>\n  );\n}`,
    'startTransition keeps the current UI interactive while preparing the next view.',
    'quiz-r6b',
    'q-r6b',
    'What is the benefit of wrapping a state update in startTransition?',
    [
      { id: 'o-r6b-a', text: 'The UI stays responsive without blocking urgent user input' },
      { id: 'o-r6b-b', text: 'It skips all React rendering' },
    ],
  ),
  'les-react-6c': makeLesson(
    'les-react-6c',
    'mod-react-6',
    '6.3 Server Components, Server Actions & Metadata',
    3,
    15,
    ['Distinguish Server Components from "use client" components', 'Use "use server" actions and native <title>/<meta> tags in React 19'],
    '**React Server Components (RSC)** run only on the server (zero client bundle size) and can `await` database queries directly. Add `"use client"` for interactive hooks, `"use server"` for Server Actions, and render `<title>` or `<meta>` directly in components in React 19!',
    'In React 19, Server Components run on the server, "use client" marks interactive islands, "use server" exposes server mutations, and document metadata tags like <title> work natively inside components.',
    'CoursePageRSC.tsx',
    `// Server Component (no "use client" needed)\nexport async function CoursePage({ title }: { title: string }) {\n  return (\n    <article>\n      <title>{title} | NovaCode</title>\n      <meta name="description" content="React 19 RSC lesson" />\n      <h1>{title}</h1>\n    </article>\n  );\n}`,
    'React 19 automatically hoists <title> and <meta> tags into <head>.',
    'quiz-r6c',
    'q-r6c',
    'Which directive marks a component that uses client-side hooks like useState?',
    [
      { id: 'o-r6c-a', text: '"use client"' },
      { id: 'o-r6c-b', text: '"use server"' },
    ],
  ),
  'les-react-6d': makeLesson(
    'les-react-6d',
    'mod-react-6',
    '6.4 TanStack Query & Server-State Caching',
    4,
    13,
    ['Fetch and cache server state with useQuery', 'Mutate data and invalidate caches with useMutation'],
    '**TanStack Query** manages asynchronous server state—caching, background refetching, retries, and cache invalidation after mutations—so you do not need to duplicate server data in Redux.',
    'TanStack Query handles loading, error, caching, and invalidation for API data automatically.',
    'CoursesQuery.tsx',
    `import { useQuery } from '@tanstack/react-query';\n\nexport function CoursesQuery() {\n  const { data, isLoading } = useQuery({\n    queryKey: ['courses'],\n    queryFn: () => fetch('/api/v1/courses').then((r) => r.json()),\n  });\n  if (isLoading) return <p>Loading...</p>;\n  return <p>Loaded {data?.length} courses</p>;\n}`,
    'queryKey uniquely identifies the cached server data.',
    'quiz-r6d',
    'q-r6d',
    'What should you call after a mutation succeeds so stale queries refetch?',
    [
      { id: 'o-r6d-a', text: 'queryClient.invalidateQueries(...)' },
      { id: 'o-r6d-b', text: 'window.location.reload()' },
    ],
  ),
  'les-react-6e': makeLesson(
    'les-react-6e',
    'mod-react-6',
    '6.5 Testing React 19 Components & Hooks',
    5,
    14,
    ['Write unit and integration tests with Vitest and Testing Library', 'Query elements by accessible role'],
    'Test React components from the user perspective using **Vitest** and **React Testing Library**: render components, query by accessible role (`getByRole`), simulate clicks, and assert visible output.',
    'Testing components by accessible roles verifies both behavior and accessibility at the same time.',
    'CounterButton.test.tsx',
    `import { render, screen, fireEvent } from '@testing-library/react';\nimport { CounterButton } from './CounterButton';\n\ntest('increments count on click', () => {\n  render(<CounterButton />);\n  const btn = screen.getByRole('button');\n  fireEvent.click(btn);\n  expect(btn).toHaveTextContent('Clicked 1');\n});`,
    'getByRole ensures your button is accessible to screen readers.',
    'quiz-r6e',
    'q-r6e',
    'Which Testing Library query is preferred because it checks accessibility?',
    [
      { id: 'o-r6e-a', text: 'getByRole' },
      { id: 'o-r6e-b', text: 'document.querySelector' },
    ],
  ),
  ...ANGULAR_LESSONS,
};

const ANSWER_KEYS: DemoQuizAnswerKey = {
  'q-r1': { correctOptionIds: ['o-r1-a'], explanation: 'JSX uses curly braces { } to evaluate expressions.' },
  'q-r1b': { correctOptionIds: ['o-r1b-a'], explanation: 'Returning null tells React to render nothing.' },
  'q-r1c': { correctOptionIds: ['o-r1c-a'], explanation: 'Stable keys let React reconcile list changes accurately.' },
  'q-r2': { correctOptionIds: ['o-r2-a'], explanation: 'Calling the useState setter schedules a re-render.' },
  'q-r2b': { correctOptionIds: ['o-r2b-a'], explanation: 'Lifting state up to a common parent lets siblings share it.' },
  'q-r3': { correctOptionIds: ['o-r3-a'], explanation: 'Cleanup runs before the next effect and on unmount.' },
  'q-r3b': { correctOptionIds: ['o-r3b-a'], explanation: 'React 19 supports ref directly as a prop on function components.' },
  'q-r3c': { correctOptionIds: ['o-r3c-a'], explanation: 'React 19 lets you render <MyContext value={...}> directly.' },
  'q-r4': { correctOptionIds: ['o-r4-a'], explanation: 'Custom hooks must start with "use" so React can enforce hook rules.' },
  'q-r4g': { correctOptionIds: ['o-r4g-a'], explanation: 'Hooks must always be called unconditionally at the top level.' },
  'q-r4b': { correctOptionIds: ['o-r4b-a'], explanation: 'The React 19 Compiler automatically memoizes pure code.' },
  'q-r4c': { correctOptionIds: ['o-r4c-a'], explanation: 'Wrapping useContext enforces Provider usage and gives clean types.' },
  'q-r4d': { correctOptionIds: ['o-r4d-a'], explanation: 'replace avoids pushing the protected URL onto browser history.' },
  'q-r4e': { correctOptionIds: ['o-r4e-a'], explanation: 'createSlice generates actions and reducers together.' },
  'q-r4f': { correctOptionIds: ['o-r4f-a'], explanation: 'next(action) passes the action down the middleware chain.' },
  'q-r5': { correctOptionIds: ['o-r5-a'], explanation: 'useActionState returns [state, formAction, isPending].' },
  'q-r5b': { correctOptionIds: ['o-r5b-a'], explanation: 'useFormStatus reads status from an ancestor <form>.' },
  'q-r5c': { correctOptionIds: ['o-r5c-a'], explanation: 'Optimistic state automatically reconciles back to source state.' },
  'q-r6': { correctOptionIds: ['o-r6-a'], explanation: 'use() can be called conditionally and unwraps Promises or Context.' },
  'q-r6b': { correctOptionIds: ['o-r6b-a'], explanation: 'Transitions keep the UI responsive during non-urgent updates.' },
  'q-r6c': { correctOptionIds: ['o-r6c-a'], explanation: '"use client" marks interactive client components.' },
  'q-r6d': { correctOptionIds: ['o-r6d-a'], explanation: 'invalidateQueries marks cached queries stale so they refetch.' },
  'q-r6e': { correctOptionIds: ['o-r6e-a'], explanation: 'getByRole tests components using accessible ARIA roles.' },
  ...ANGULAR_ANSWER_KEYS,
};

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch {
    // ignore storage errors
  }
  return { user: null, enrollments: [], completedLessons: {}, attempts: {}, customCourses: [] };
}

function saveState(state: DemoState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const demoEngine = {
  register(email: string, displayName: string): AuthResponse {
    const state = loadState();
    const user: User = {
      id: 'demo-user-1',
      email: email.trim().toLowerCase(),
      display_name: displayName.trim(),
      role: email.includes('admin') ? 'admin' : 'learner',
    };
    state.user = user;
    saveState(state);
    return { user, access_token: 'demo-token' };
  },

  login(email: string, password: string): AuthResponse {
    if (password.length < 4) throw new Error('Invalid email or password');
    const state = loadState();
    const normalized = email.trim().toLowerCase();
    const user: User = {
      id: 'demo-user-1',
      email: normalized,
      display_name: normalized.startsWith('admin') ? 'Course Author' : 'Alex Learner',
      role: normalized.startsWith('admin') ? 'admin' : 'learner',
    };
    state.user = user;
    saveState(state);
    return { user, access_token: 'demo-token' };
  },

  logout(): void {
    const state = loadState();
    state.user = null;
    saveState(state);
  },

  me(): User | null {
    return loadState().user;
  },

  listCourses(topic?: string): CourseSummary[] {
    const state = loadState();
    const all = [...SEED_COURSES, ...state.customCourses];
    if (!topic) return all;
    const q = topic.toLowerCase();
    return all.filter((c) => c.title.toLowerCase().includes(q) || c.topics.some((t) => t.toLowerCase().includes(q)));
  },

  getCourse(courseId: string): CourseDetail {
    const state = loadState();
    const found = [...SEED_COURSES, ...state.customCourses].find((c) => c.id === courseId);
    if (!found) throw new Error('Course not found');
    return found;
  },

  enroll(courseId: string, levelId?: string): Enrollment {
    const state = loadState();
    if (!state.user) throw new Error('Please sign in first');
    const course = this.getCourse(courseId);
    const chosenLevel =
      course.levels.find((l) => l.id === levelId) ||
      course.levels.find((l) => l.is_default) ||
      course.levels[0];
    const existing = state.enrollments.find((e) => e.course_id === courseId);
    if (existing) {
      existing.selected_level_id = chosenLevel.id;
      saveState(state);
      return existing;
    }
    const enrollment: Enrollment = {
      id: `enr-${Date.now()}`,
      course_id: courseId,
      selected_level_id: chosenLevel.id,
      status: 'active',
      enrolled_at: new Date().toISOString(),
      completed_at: null,
    };
    state.enrollments.push(enrollment);
    saveState(state);
    return enrollment;
  },

  myEnrollments(): Enrollment[] {
    return loadState().enrollments;
  },

  getLesson(lessonId: string): LessonDetail {
    const lesson = SEED_LESSONS[lessonId];
    if (!lesson) throw new Error('Lesson not found');
    return lesson;
  },

  getProgress(courseId: string): CourseProgress {
    const state = loadState();
    const enrollment = state.enrollments.find((e) => e.course_id === courseId);
    if (!enrollment) throw new Error('Not enrolled');
    const course = this.getCourse(courseId);
    const level = course.levels.find((l) => l.id === enrollment.selected_level_id) || course.levels[0];
    const orderedLessons = level.modules.flatMap((m) => m.lessons);
    const completed = state.completedLessons[courseId] || [];
    const total = orderedLessons.length;
    const pct = total > 0 ? Math.round((completed.length / total) * 100) : 0;
    const next = orderedLessons.find((l) => !completed.includes(l.id))?.id || null;
    return {
      course_id: courseId,
      enrollment_id: enrollment.id,
      selected_level_id: level.id,
      completed_lesson_ids: completed,
      total_lessons: total,
      progress_percent: pct,
      course_completed: total > 0 && completed.length >= total,
      next_lesson_id: next,
    };
  },

  completeLesson(courseId: string, lessonId: string): CourseProgress {
    const state = loadState();
    const list = state.completedLessons[courseId] || [];
    if (!list.includes(lessonId)) {
      list.push(lessonId);
      state.completedLessons[courseId] = list;
    }
    const enr = state.enrollments.find((e) => e.course_id === courseId);
    const course = this.getCourse(courseId);
    const level = course.levels.find((l) => l.id === enr?.selected_level_id) || course.levels[0];
    const total = level.modules.flatMap((m) => m.lessons).length;
    if (enr && list.length >= total) {
      enr.status = 'completed';
      enr.completed_at = new Date().toISOString();
    }
    saveState(state);
    return this.getProgress(courseId);
  },

  startAttempt(quizId: string): QuizAttemptResponse {
    const state = loadState();
    const prevCount = Object.values(state.attempts).filter((a) => a.quizId === quizId).length;
    const id = `att-${Date.now()}`;
    state.attempts[id] = { quizId, attemptNumber: prevCount + 1 };
    saveState(state);
    return {
      id,
      quiz_id: quizId,
      attempt_number: prevCount + 1,
      score: null,
      passed: null,
      started_at: new Date().toISOString(),
      submitted_at: null,
      remediation: null,
      feedback: [],
    };
  },

  submitAttempt(attemptId: string, answers: Record<string, string[]>): QuizAttemptResponse {
    const state = loadState();
    const meta = state.attempts[attemptId];
    if (!meta) throw new Error('Attempt not found');
    const lesson = Object.values(SEED_LESSONS).find((l) => l.quiz?.id === meta.quizId);
    if (!lesson?.quiz) throw new Error('Quiz not found');

    let earned = 0;
    let total = 0;
    const missed: string[] = [];
    const feedback = lesson.quiz.questions.map((q) => {
      total += q.points;
      const key = ANSWER_KEYS[q.id];
      const selected = answers[q.id] || [];
      const correct =
        key &&
        selected.length === key.correctOptionIds.length &&
        selected.every((id) => key.correctOptionIds.includes(id));
      if (correct) earned += q.points;
      else missed.push(q.prompt);
      return { question_id: q.id, correct: Boolean(correct), explanation: key?.explanation || '' };
    });

    const score = total > 0 ? Math.round((earned / total) * 100) : 0;
    const passed = score >= lesson.quiz.passing_score;

    return {
      id: attemptId,
      quiz_id: meta.quizId,
      attempt_number: meta.attemptNumber,
      score,
      passed,
      started_at: new Date().toISOString(),
      submitted_at: new Date().toISOString(),
      remediation: passed
        ? null
        : `You scored ${score}% (need ${lesson.quiz.passing_score}%). Let's review: ${missed.join(' ')}. Tip: Check the React 19 code demo above and try again!`,
      feedback,
    };
  },

  askTutor(lessonId: string, question: string): TutorAskResponse {
    const lesson = this.getLesson(lessonId);
    const q = question.toLowerCase();
    let answer = `Great question about **${lesson.title}**! `;
    if (q.includes('action') || q.includes('useactionstate')) {
      answer += 'In React 19, `useActionState(fn, initialState)` returns `[state, formAction, isPending]` and handles async form submissions automatically.';
    } else if (q.includes('optimistic')) {
      answer += '`useOptimistic` updates the UI immediately while an async action runs, then reconciles back to the real state.';
    } else if (q.includes('use(') || q.includes('promise')) {
      answer += 'React 19 `use()` can unwrap a Promise (inside `<Suspense>`) or read Context—even inside conditionals!';
    } else if (q.includes('ref')) {
      answer += 'In React 19, function components accept `ref` directly as a regular prop without needing `forwardRef`.';
    } else if (q.includes('signal') || q.includes('computed')) {
      answer += 'Angular 22 Signals (`signal()`, `computed()`, `linkedSignal()`, `resource()`) track dependencies automatically for fine-grained, zoneless-ready reactivity.';
    } else if (q.includes('rxjs') || q.includes('switchmap') || q.includes('observable')) {
      answer += 'In RxJS, `switchMap` cancels prior in-flight requests (great for search), `exhaustMap` ignores duplicates while busy, and `takeUntilDestroyed()` prevents memory leaks.';
    } else if (q.includes('defer') || q.includes('ssr') || q.includes('hydration')) {
      answer += 'Angular `@defer (on viewport)` splits heavy UI out of the initial bundle, and SSR with incremental hydration + event replay makes pages fast and SEO-friendly.';
    } else if (q.includes('rsc') || q.includes('server')) {
      answer += 'Server Components run on the server with zero client JS, while `"use client"` marks interactive components.';
    } else {
      answer += `Key takeaway: ${lesson.objectives[0]}. Try reading "${lesson.code_examples[0]?.title}" line by line!`;
    }
    return { answer, provider: 'demo-tutor', model: 'grok-demo-simulator', fallback_used: false };
  },

  createCourse(title: string, slug: string, description: string, topics: string[]): CourseSummary {
    const state = loadState();
    const course: CourseDetail = {
      id: `course-${Date.now()}`,
      slug,
      title,
      description,
      topics,
      status: 'published',
      levels: [{ id: `lvl-${Date.now()}`, name: 'Beginner', sequence: 1, is_default: true, required_score: 70, modules: [] }],
    };
    state.customCourses.push(course);
    saveState(state);
    return course;
  },
};
