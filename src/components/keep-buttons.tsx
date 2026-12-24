"use client";
import { useState } from "react";
import { Icon } from "./icons";
import { toggle, useList, type FollowItem, type SavedItem } from "./library-store";

function Failed({ show }: { show: boolean }) {
  return <span role="status" className="small muted">{show ? "This browser is blocking storage, so it cannot be kept." : ""}</span>;
}

export function SaveButton({ item }: { item: Omit<SavedItem, "savedAt"> }) {
  const on = useList("saved").some((x) => x.key === item.key);
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button type="button" className="btn quiet sm" aria-pressed={on} onClick={() => setFailed(!toggle("saved", { ...item, savedAt: new Date().toISOString() }))}>
        <Icon name="bookmark" size={16} fill={on} />{on ? "Saved" : "Save"}
      </button>
      <Failed show={failed} />
    </>
  );
}

export function FollowButton({ item }: { item: Omit<FollowItem, "key"> }) {
  const key = `${item.kind}:${item.id}`;
  const on = useList("follows").some((x) => x.key === key);
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button type="button" className="btn quiet sm" aria-pressed={on} onClick={() => setFailed(!toggle("follows", { ...item, key }))}>
        <Icon name={on ? "check" : "plus"} size={16} />{on ? "Following" : "Follow"}<span className="sr"> {item.title}</span>
      </button>
      <Failed show={failed} />
    </>
  );
}
