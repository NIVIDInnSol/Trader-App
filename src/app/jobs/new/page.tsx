"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { WithMe } from "@/components/demo";
import { postJob } from "@/lib/demo/store";
import { TIMINGS, TRADES } from "@/lib/config";
import { BackLink, Notice } from "@/components/ui";

export default function NewJobPage() {
  return (
    <Suspense>
      <NewJob />
    </Suspense>
  );
}

/** Shrinks a photo so several fit in browser storage (and upload fast on mobile data later). */
function resize(file: File, max = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Not an image"));
    };
    img.src = url;
  });
}

const MAX_PHOTOS = 4;

function NewJob() {
  const router = useRouter();
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState<string>();
  const welcome = useSearchParams().get("welcome");
  return (
    <WithMe>
      {(_d, me) =>
        me.role !== "customer" ? (
          <p className="card text-muted">Only customers can post jobs.</p>
        ) : (
          <div className="flex flex-col gap-5">
            <BackLink href="/jobs">My jobs</BackLink>
            <h1 className="h1">Post a job</h1>
            <Notice message={welcome ? `Welcome, ${me.full_name.split(" ")[0]}! Post your first job and local tradespeople will start quoting.` : undefined} />
            <form
              className="card flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const get = (k: string) => String(f.get(k) ?? "").trim();
                const id = postJob(me.id, {
                  title: get("title"),
                  description: get("description"),
                  trade: get("trade"),
                  postcode: get("postcode"),
                  timing: get("timing"),
                  photos,
                });
                router.push(`/jobs/${id}?posted=1`);
              }}
            >
              <div>
                <label htmlFor="trade" className="label">What kind of trade?</label>
                <select id="trade" name="trade" required defaultValue="" className="input">
                  <option value="" disabled>Choose a trade</option>
                  {TRADES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="title" className="label">Job title</label>
                <input id="title" name="title" required minLength={3} maxLength={120} className="input" placeholder="e.g. Replace leaking kitchen tap" />
              </div>
              <div>
                <label htmlFor="description" className="label">Describe the job</label>
                <textarea id="description" name="description" required rows={5} maxLength={4000} className="textarea" placeholder="What needs doing, any materials you already have, access details…" />
              </div>
              <div>
                <label htmlFor="photos" className="label">
                  Photos <span className="font-normal text-muted">(optional, up to {MAX_PHOTOS})</span>
                </label>
                <input
                  id="photos"
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={photos.length >= MAX_PHOTOS}
                  onChange={async (e) => {
                    const files = [...(e.target.files ?? [])].slice(0, MAX_PHOTOS - photos.length);
                    e.target.value = "";
                    setPhotoError(undefined);
                    try {
                      const added = await Promise.all(files.map((f) => resize(f)));
                      setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS));
                    } catch {
                      setPhotoError("One of those files isn't a photo we can read. Try a JPG or PNG.");
                    }
                  }}
                  className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-xl file:border file:border-gray-300 file:bg-white file:px-4 file:font-semibold"
                />
                <p className="mt-1 text-xs text-muted">Photos help tradespeople quote accurately, without a visit.</p>
                {photoError && <p role="alert" className="mt-1 text-sm font-medium text-warn">{photoError}</p>}
                {photos.length > 0 && (
                  <ul className="mt-2 grid grid-cols-4 gap-2">
                    {photos.map((src, i) => (
                      <li key={i} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                        <img src={src} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                          className="absolute top-1 right-1 flex h-8 w-8 items-center justify-center rounded-full bg-ink/80 text-white"
                          aria-label={`Remove photo ${i + 1}`}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="postcode" className="label">Postcode</label>
                  <input id="postcode" name="postcode" required maxLength={10} defaultValue={me.postcode ?? ""} className="input uppercase" />
                </div>
                <div>
                  <label htmlFor="timing" className="label">When?</label>
                  <select id="timing" name="timing" defaultValue="Within a week" className="input">
                    {TIMINGS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-dark">
                Tradespeople will see your Customer Trust rating. Paying on time gets you more quotes and better prices.
              </p>
              <button className="btn-primary w-full">Post job &amp; get quotes</button>
            </form>
          </div>
        )
      }
    </WithMe>
  );
}
