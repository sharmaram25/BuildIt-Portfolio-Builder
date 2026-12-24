import { useState } from 'react';
import { Modal } from '../ui';
import { useEditor } from '../store/editor';
import { useToast } from '../store/toast';
import { ownDetails } from '../lib/sample';
import { applyDetails } from '../lib/details';

const FIELDS = [
  { key: 'name', label: 'Full name', placeholder: 'e.g. Ada Mensah', autoComplete: 'name', required: true },
  { key: 'headline', label: 'What you do', placeholder: 'e.g. Data scientist, or Nursing student', hint: 'The line under your name.', autoComplete: 'organization-title' },
  { key: 'email', label: 'Email', type: 'email', placeholder: 'you@yourmail.com', autoComplete: 'email', half: true },
  { key: 'phone', label: 'Phone (optional)', type: 'tel', placeholder: 'Leave empty to hide', autoComplete: 'tel', half: true },
  { key: 'location', label: 'Location (optional)', placeholder: 'e.g. Accra, Ghana', autoComplete: 'address-level2' },
];

function Form({ onClose }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const [d, setD] = useState(() => ownDetails(project));
  const submit = (e) => {
    e.preventDefault();
    actions.apply(applyDetails(project, d));
    onClose();
    toast.success('Your details are on your website and résumé', { action: { label: 'Undo', onClick: actions.undo } });
  };
  return (
    <form onSubmit={submit}>
      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        {FIELDS.map((f, i) => (
          <div key={f.key} className={f.half ? '' : 'col-span-2'}>
            <label className="field-label" htmlFor={`d-${f.key}`}>{f.label}</label>
            <input
              id={`d-${f.key}`}
              className="input h-10 text-[14px]"
              type={f.type || 'text'}
              value={d[f.key]}
              placeholder={f.placeholder}
              autoComplete={f.autoComplete}
              required={f.required}
              maxLength={120}
              data-autofocus={i === 0 ? '' : undefined}
              onChange={(e) => setD({ ...d, [f.key]: e.target.value })}
            />
            {f.hint && <p className="field-hint">{f.hint}</p>}
          </div>
        ))}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn btn-md btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-md btn-primary">Use these details</button>
      </div>
    </form>
  );
}

export default function DetailsDialog({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Your details" description="Fill these in once. They replace the example person on your website and résumé, and you can change them any time.">
      <Form onClose={onClose} />
    </Modal>
  );
}
