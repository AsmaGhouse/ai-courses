import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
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
import { type AvatarState } from './CartoonTeacherAvatar';
import { InteractiveCodeEditor } from './InteractiveCodeEditor';
import { LessonVideoPlayer } from './LessonVideoPlayer';

export function LessonPlayerPage() {
  const { courseId = '', lessonId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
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
      const text = res.hint ? `${res.answer}\n\n[Debug: ${res.hint}]` : res.answer;
      setChatHistory((prev) => [...prev, { role: 'assistant', text }]);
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
      queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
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

  if (isLoading || !lesson) {
    return <p className="text-sm text-slate-500">Loading lesson...</p>;
  }

  const activeLevel =
    course?.levels.find((l) => l.id === progress?.selected_level_id) || course?.levels[0];
  const allLessons = activeLevel?.modules.flatMap((m) => m.lessons) || [];
  const currentIdx = allLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;
  const isCompleted = progress?.completed_lesson_ids.includes(lesson.id);

  function goToLesson(targetLessonId: string) {
    setAttempt(null);
    setQuizResult(null);
    setChatHistory([]);
    navigate(`/learn/${courseId}/${targetLessonId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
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
        <Card className="border-emerald-200 bg-emerald-50">
          <div className="flex items-center gap-3">
            <Award className="h-8 w-8 text-emerald-600" />
            <div>
              <h2 className="font-bold text-emerald-950">Congratulations! Course Completed</h2>
              <p className="text-sm text-emerald-800">
                You completed all required lessons in your React 19 path. Your progress is saved.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-1">
        {allLessons.length > 0 && currentIdx >= 0 && (
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Lesson {currentIdx + 1} of {allLessons.length} • {lesson.estimated_minutes} min
          </p>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {lesson.title}
        </h1>
      </div>

      <LessonVideoPlayer
        lessonTitle={lesson.title}
        avatarState={avatarState}
        transcript={lesson.transcript}
        onStateChange={setAvatarState}
        onVideoComplete={() => {
          if (!isCompleted && !completeMutation.isPending) {
            completeMutation.mutate();
          }
        }}
        onPrepareSpeech={async () => {
          const codeSummary = lesson.code_examples
            .map((ex) => `${ex.title}: ${ex.explanation}\nCode:\n${ex.source_code}`)
            .join('\n\n');
          const prompt =
            `Explain the entire lesson "${lesson.title}" clearly as a friendly teacher speaking aloud. ` +
            `Cover all learning objectives (${lesson.objectives.join('; ')}), the full lesson concepts, ` +
            `and walk through the code example step-by-step:\n${codeSummary}`;

          try {
            const res = await apiClient.askTutor(lesson.id, prompt.slice(0, 3500));
            if (!res.fallback_used && res.answer) {
              return res.answer;
            }
          } catch {
            // Fall back to structured full lesson script below
          }

          return [
            lesson.transcript,
            `Learning objectives: ${lesson.objectives.join('. ')}.`,
            lesson.content_markdown,
            ...lesson.code_examples.map(
              (ex) => `Let's look at the example ${ex.title}. ${ex.explanation}`,
            ),
          ].join('\n\n');
        }}
      />

      {/* Previous / Next Video Bar below the video player */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm">
        <Button
          variant="secondary"
          disabled={!prevLesson}
          onClick={() => prevLesson && goToLesson(prevLesson.id)}
        >
          <ArrowLeft className="h-4 w-4" /> Previous Video
        </Button>

        {allLessons.length > 0 && currentIdx >= 0 && (
          <span className="text-xs font-semibold text-slate-500">
            Lesson {currentIdx + 1} of {allLessons.length}
          </span>
        )}

        <Button
          disabled={!nextLesson}
          onClick={() => nextLesson && goToLesson(nextLesson.id)}
        >
          Next Video <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        {/* Main Lesson + Code Demo + Quiz */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Learning Objectives
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                {lesson.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>
            <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {lesson.content_markdown}
            </div>
          </Card>

          {lesson.code_examples.map((ex) => (
            <InteractiveCodeEditor
              key={ex.id}
              title={ex.title}
              initialCode={ex.source_code}
              explanation={ex.explanation}
            />
          ))}

          {lesson.quiz && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Lesson Quiz</h2>
                  <p className="text-xs text-slate-500">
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
                    <div key={q.id} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-sm font-semibold text-slate-900">
                        {idx + 1}. {q.prompt}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt) => {
                          const checked = (selectedAnswers[q.id] || []).includes(opt.id);
                          return (
                            <label
                              key={opt.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                                checked
                                  ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-950'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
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
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-amber-200 bg-amber-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      Score: {quizResult.score}% — {quizResult.passed ? 'Passed!' : 'Needs Review'}
                    </span>
                    {!quizResult.passed && (
                      <Button variant="secondary" onClick={handleStartQuiz} className="px-3 py-1 text-xs">
                        <RotateCcw className="h-3.5 w-3.5" /> Retry Quiz
                      </Button>
                    )}
                  </div>

                  {quizResult.remediation && (
                    <div className="rounded-xl border border-amber-200 bg-white p-3 text-sm text-slate-700">
                      <p className="mb-1 text-xs font-bold uppercase text-amber-700">
                        AI Teacher Remediation
                      </p>
                      {quizResult.remediation}
                    </div>
                  )}

                  <ul className="space-y-1 text-xs text-slate-700">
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

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <Button
              variant="secondary"
              disabled={!prevLesson}
              onClick={() => prevLesson && goToLesson(prevLesson.id)}
            >
              <ArrowLeft className="h-4 w-4" /> Previous Video
            </Button>

            <Button
              variant="secondary"
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
            >
              {isCompleted ? 'Completed ✓' : 'Mark Lesson Complete'}
            </Button>

            <Button
              disabled={!nextLesson}
              onClick={() => nextLesson && goToLesson(nextLesson.id)}
            >
              Next Video <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* AI Tutor Side Panel */}
        <Card className="flex h-[420px] flex-col justify-between gap-3 sm:h-[500px] lg:sticky lg:top-20 lg:h-[560px]">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              <h2 className="font-bold text-slate-900">Ask AI Tutor</h2>
            </div>
            <Badge tone="indigo">Grok</Badge>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto pr-1 text-sm">
            {chatHistory.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                Stuck on a concept in <strong>{lesson.title}</strong>? Ask me for an example or hint!
              </p>
            )}
            {chatHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-3 ${
                  msg.role === 'user'
                    ? 'ml-6 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'mr-4 border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <form onSubmit={handleAskTutor} className="flex gap-2 border-t border-slate-200 pt-3">
            <input
              value={tutorInput}
              onChange={(e) => {
                setTutorInput(e.target.value);
                if (e.target.value.length > 0 && avatarState === 'idle') {
                  setAvatarState('listening');
                }
              }}
              placeholder="Ask about this lesson..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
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
