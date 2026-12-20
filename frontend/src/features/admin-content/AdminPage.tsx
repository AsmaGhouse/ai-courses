import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiClient } from '../../services/apiClient';

export function AdminPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [topics, setTopics] = useState('Python, FastAPI');
  const [createdMsg, setCreatedMsg] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient.createCourse(
        title,
        slug,
        description,
        topics.split(',').map((t) => t.trim()).filter(Boolean),
      ),
    onSuccess: (course) => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setCreatedMsg(`Published "${course.title}" to catalog!`);
      setTitle('');
      setSlug('');
      setDescription('');
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setCreatedMsg(null);
    createMutation.mutate();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Admin Course Studio</h1>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Course Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FastAPI Backend Engineering"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Slug</label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="fastapi-backend-engineering"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Topics (comma-separated)
            </label>
            <input
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Publishing...' : 'Create & Publish Course'}
          </Button>

          {createdMsg && <p className="text-sm font-medium text-emerald-600">{createdMsg}</p>}
          {createMutation.isError && (
            <p className="text-sm font-medium text-rose-600">
              {createMutation.error instanceof Error ? createMutation.error.message : 'Failed'}
            </p>
          )}
        </form>
      </Card>
    </div>
  );
}
