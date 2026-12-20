import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiClient } from '../../services/apiClient';
import type { QuizAttemptResponse } from '../../types/api';
import { CartoonTeacherAvatar, type AvatarState } from './CartoonTeacherAvatar';

export function LessonPlayerPage() {
  const { courseId = '', lessonId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tutorInput, setTutorInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);

  const [attempt, setAttempt] = useState<QuizAttemptResponse | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string[]>>({});
  const [quizResult, setQuizResult] = useState<QuizAttemptResponse | null>(null);

  const { data: course } = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => apiClient.getCourse(courseId),
    enabled: Boolean(courseId),
  });

  const { data: lesson, isLoading } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: () => apiClient.getLesson(lessonId),
    enabled: Boolean(lessonId),
  });

  const { data: progress } = useQuery({
    queryKey: ['progress', courseId],
    queryFn: () => apiClient.getProgress(courseId),
    enabled: Boolean(courseId),
  });

  const tutorMutation = useMutation({
    mutationFn: (q: string) => apiClient.askTutor(lessonId, q),
    onMutate: () => setAvatarState('thinking'),
    onSuccess: (res) => {
      setChatHistory((prev) => [...prev, { role: 'assistant', text: res.answer }]);
      setAvatarState('idle');
    },
    onError: () => {
      setChatHistory((prev) => [
        ...prev,
        { role: 'assistant', text: 'Sorry, the AI tutor is temporarily unavailable. Please try again.' },
      ]);
      setAvatarState('idle');
    },
  });

  const completeMutation = useMutation({
    mutationFn: () => apiClient.completeLesson(courseId, lessonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress', courseId] });
    },
  });

  async function handleStartQuiz() {
    if (!lesson?.quiz) return;
    setQuizResult(null);
    setSelectedAnswers({});
    const att = await apiClient.startAttempt(lesson.quiz.id);
    setAttempt(att);
  }

  async function handleSubmitQuiz() {
    if (!attempt) return;
    setAvatarState('thinking');
    const result = await apiClient.submitAttempt(attempt.id, selectedAnswers);
    setQuizResult(result);
    setAvatarState('idle');
    if (result.passed) {
      completeMutation.mutate();
    }
  }

  function handleAskTutor(e: FormEvent) {
    e.preventDefault();
    const trimmed = tutorInput.trim();
    if (!trimmed) return;
    setChatHistory((prev) => [...prev, { role: 'user', text: trimmed }]);
    setTutorInput('');
    tutorMutation.mutate(trimmed);
  }

  function copyCode(id: string, code: string) {
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  if (isLoading || !lesson) {
    return <p className="text-sm text-slate-400">Loading lesson...</p>;
  }

  const activeLevel =
    course?.levels.find((l) => l.id === progress?.selected_level_id) || course?.levels[0];
  const allLessons = activeLevel?.modules.flatMap((m) => m.lessons) || [];
  const currentIdx = allLessons.findIndex((l) => l.id === lesson.id);
  const nextLesson = currentIdx >= 0 && currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;
  const isCompleted = progress?.completed_lesson_ids.includes(lesson.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <div className="flex items-center gap-2">
          {progress && <Badge tone="indigo">Course Progress: {progress.progress_percent}%</Badge>}
          {isCompleted && (
            <Badge tone="emerald">
              <CheckCircle2 className="mr-1 h-3 w-3" /> Lesson Completed
            </Badge>
          )}
        </div>
      </div>

      {progress?.course_completed && (
        <Card className="border-emerald-500/40 bg-emerald-500/10">
          <div className="flex items-center gap-3">
            <Award className="h-8 w-8 text-emerald-400" />
            <div>
              <h2 className="font-semibold text-white">Congratulations! Level / Course Completed</h2>
              <p className="text-sm text-emerald-200">
                You completed all required lessons in your selected path. Your progress is saved.
              </p>
            </div>
          </div>
        </Card>
      )}

      <CartoonTeacherAvatar
        state={avatarState}
        transcript={lesson.transcript}
        onStateChange={setAvatarState}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Lesson + Code Demo + Quiz */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4">
            <h1 className="text-2xl font-bold text-white">{lesson.title}</h1>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Learning Objectives
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
                {lesson.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>
            <div className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {lesson.content_markdown}
            </div>
          </Card>

          {lesson.code_examples.map((ex) => (
            <Card key={ex.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-white">Code Demo: {ex.title}</h2>
                <Button
                  variant="secondary"
                  className="px-3 py-1 text-xs"
                  onClick={() => copyCode(ex.id, ex.source_code)}
                >
                  {copiedId === ex.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === ex.id ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed text-indigo-200">
                <code>{ex.source_code}</code>
              </pre>
              {ex.explanation && <p className="text-xs text-slate-400">{ex.explanation}</p>}
            </Card>
          ))}

          {lesson.quiz && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Lesson Quiz</h2>
                  <p className="text-xs text-slate-400">
                    Passing score: {lesson.quiz.passing_score}%
                  </p>
                </div>
                {!attempt && !quizResult && (
                  <Button onClick={handleStartQuiz}>Start Quiz</Button>
                )}
              </div>

              {attempt && !quizResult && (
                <div className="space-y-4">
                  {lesson.quiz.questions.map((q, idx) => (
                    <div key={q.id} className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                      <p className="text-sm font-medium text-white">
                        {idx + 1}. {q.prompt}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt) => {
                          const checked = (selectedAnswers[q.id] || []).includes(opt.id);
                          return (
                            <label
                              key={opt.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                                checked
                                  ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                  : 'border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name={q.id}
                                checked={checked}
                                onChange={() =>
                                  setSelectedAnswers((prev) => ({ ...prev, [q.id]: [opt.id] }))
                                }
                              />
                              <span>{opt.text}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  <Button onClick={handleSubmitQuiz}>Submit Answers</Button>
                </div>
              )}

              {quizResult && (
                <div
                  className={`space-y-3 rounded-xl border p-4 ${
                    quizResult.passed
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-amber-500/40 bg-amber-500/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      Score: {quizResult.score}% — {quizResult.passed ? 'Passed!' : 'Needs Review'}
                    </span>
                    {!quizResult.passed && (
                      <Button variant="secondary" onClick={handleStartQuiz} className="px-3 py-1 text-xs">
                        <RotateCcw className="h-3.5 w-3.5" /> Retry Quiz
                      </Button>
                    )}
                  </div>

                  {quizResult.remediation && (
                    <div className="rounded-lg bg-slate-950/70 p-3 text-sm text-amber-100">
                      <p className="mb-1 text-xs font-semibold uppercase text-amber-400">
                        AI Teacher Remediation
                      </p>
                      {quizResult.remediation}
                    </div>
                  )}

                  <ul className="space-y-1 text-xs text-slate-200">
                    {quizResult.feedback.map((fb) => (
                      <li key={fb.question_id}>
                        {fb.correct ? '✓' : '✗'} {fb.explanation}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}

          <div className="flex items-center justify-between">
            <Button
              variant="secondary"
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
            >
              {isCompleted ? 'Completed ✓' : 'Mark Lesson Complete'}
            </Button>

            {nextLesson && (
              <Button
                onClick={() => {
                  setAttempt(null);
                  setQuizResult(null);
                  setChatHistory([]);
                  navigate(`/learn/${courseId}/${nextLesson.id}`);
                }}
              >
                Next Lesson <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* AI Tutor Side Panel */}
        <Card className="flex h-[540px] flex-col justify-between gap-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-400" />
              <h2 className="font-semibold text-white">Ask AI Tutor</h2>
            </div>
            <Badge tone="slate">Grok</Badge>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto pr-1 text-sm">
            {chatHistory.length === 0 && (
              <p className="text-xs text-slate-400">
                Stuck on a concept in <strong>{lesson.title}</strong>? Ask me for an example or hint!
              </p>
            )}
            {chatHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-3 ${
                  msg.role === 'user'
                    ? 'ml-6 bg-indigo-600 text-white'
                    : 'mr-4 border border-slate-800 bg-slate-950 text-slate-200'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <form onSubmit={handleAskTutor} className="flex gap-2 border-t border-slate-800 pt-3">
            <input
              value={tutorInput}
              onChange={(e) => {
                setTutorInput(e.target.value);
                if (e.target.value.length > 0 && avatarState === 'idle') {
                  setAvatarState('listening');
                }
              }}
              placeholder="Ask about this lesson..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
            <Button type="submit" disabled={tutorMutation.isPending} aria-label="Send question">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
