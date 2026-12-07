import React from 'react';
import { Button, Modal, TextInput } from '@mantine/core';

/** The four App modals (roadmap v4 1e): save, share link, confirm, error.
 *  They share one shell (centered, no transition, .modal-stack/.modal-actions);
 *  all strings come in as props — the STR table stays in app-strings.tsx. */

function ModalActions({ children }: { children: React.ReactNode }): JSX.Element {
  return <div className="modal-actions">{children}</div>;
}

/** Shared modal shell: centered, no transition (the app renders its own chrome). */
function AppModal({
  opened, onClose, title, children,
}: {
  opened: boolean; onClose: () => void; title: string; children: React.ReactNode;
}): JSX.Element {
  return (
    <Modal opened={opened} onClose={onClose} title={title} transitionProps={{ duration: 0 }} centered>
      {children}
    </Modal>
  );
}

export function SaveModal({
  opened,
  onClose,
  title,
  nameLabel,
  cancelLabel,
  saveLabel,
  savedListLabel,
  deleteAria,
  draft,
  onDraftChange,
  onSubmit,
  savedNames,
  onPick,
  onDeleteOne,
}: {
  opened: boolean;
  onClose: () => void;
  title: string;
  nameLabel: string;
  cancelLabel: string;
  saveLabel: string;
  savedListLabel: string;
  deleteAria: (name: string) => string;
  draft: string;
  onDraftChange: (v: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  savedNames: string[];
  onPick: (name: string) => void;
  onDeleteOne: (name: string) => void;
}): JSX.Element {
  return (
    <AppModal opened={opened} onClose={onClose} title={title}>
      <form onSubmit={onSubmit} className="modal-stack">
        <TextInput
          label={nameLabel}
          value={draft}
          onChange={(e) => onDraftChange(e.currentTarget.value)}
          data-autofocus
        />
        <ModalActions>
          <Button variant="default" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button type="submit" variant="filled" color="brand" disabled={!draft.trim()}>
            {saveLabel}
          </Button>
        </ModalActions>
      </form>
      {savedNames.length > 0 && (
        <div className="saved-list">
          <p className="muted">{savedListLabel}</p>
          {savedNames.map((n) => (
            <div key={n} className="saved-item">
              <button
                type="button"
                className="saved-item-name"
                onClick={() => onPick(n)}
              >
                {n}
              </button>
              <Button
                size="xs"
                variant="light"
                color="red"
                onClick={() => onDeleteOne(n)}
                aria-label={deleteAria(n)}
              >
                🗑
              </Button>
            </div>
          ))}
        </div>
      )}
    </AppModal>
  );
}

export function ShareModal({
  url,
  onClose,
  title,
  closeLabel,
  linkAria,
}: {
  url: string | null;
  onClose: () => void;
  title: string;
  closeLabel: string;
  linkAria: string;
}): JSX.Element {
  return (
    <AppModal opened={url !== null} onClose={onClose} title={title}>
      <div className="modal-stack">
        <TextInput
          readOnly
          value={url ?? ''}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={linkAria}
        />
        <ModalActions>
          <Button variant="default" onClick={onClose}>
            {closeLabel}
          </Button>
        </ModalActions>
      </div>
    </AppModal>
  );
}

export function ConfirmModal({
  opened,
  onClose,
  onConfirm,
  title,
  body,
  cancelLabel,
  actionLabel,
  destructive,
}: {
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  cancelLabel: string;
  actionLabel: string;
  destructive: boolean;
}): JSX.Element {
  return (
    <AppModal opened={opened} onClose={onClose} title={title}>
      <div className="modal-stack">
        <p className="muted" style={{ margin: 0 }}>{body}</p>
        <ModalActions>
          <Button variant="default" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant="filled" color={destructive ? 'red' : 'brand'} onClick={onConfirm}>
            {actionLabel}
          </Button>
        </ModalActions>
      </div>
    </AppModal>
  );
}

export function ErrorModal({
  message,
  onClose,
  title,
}: {
  message: string | null;
  onClose: () => void;
  title: string;
}): JSX.Element {
  return (
    <AppModal opened={message !== null} onClose={onClose} title={title}>
      <div className="modal-stack">
        <p style={{ margin: 0 }}>{message}</p>
        <ModalActions>
          <Button variant="default" onClick={onClose}>OK</Button>
        </ModalActions>
      </div>
    </AppModal>
  );
}
