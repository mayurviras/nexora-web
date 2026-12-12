"use client";

import { Camera, Check, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CharImage } from "@/components/ui/char-image";
import { Chip } from "@/components/ui/chip";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { describeCustomCharacter, saveCustomCharacter } from "@/lib/api";
import { FLIRT_LEVELS, GENDERS, MOODS, PERSONALITIES, RELATIONS } from "@/lib/character-options";
import { resizeImage } from "@/lib/image-resize";
import type { CustomCharacter } from "@/lib/types";
import { cn, errorMessage } from "@/lib/utils";
import { uploadCustomCharacterPhoto } from "@/services/auth";
import { useCatalog } from "@/stores/catalog";
import { toast } from "@/stores/ui";

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 md:p-6">
      <h2 className="text-base font-bold">{title}</h2>
      {hint ? <p className="mt-1 text-[13px] leading-relaxed text-ink-3">{hint}</p> : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function CharacterForm({ initial }: { initial?: CustomCharacter }) {
  const router = useRouter();
  const customs = useCatalog((s) => s.customs);
  const setCustoms = useCatalog((s) => s.setCustoms);

  const [name, setName] = useState(initial?.name ?? "");
  const [age, setAge] = useState(initial?.age ? String(initial.age) : "");
  const [gender, setGender] = useState(initial?.gender ?? "Female");
  const [type, setType] = useState<"roleplay" | "scenario">(initial?.char_type ?? "roleplay");
  const [relation, setRelation] = useState(initial?.relation ?? "");
  const [mood, setMood] = useState(initial?.mood ?? "");
  const [personality, setPersonality] = useState(initial?.personality ?? "");
  const [flirt, setFlirt] = useState(initial?.flirt_level ?? 3);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [brief, setBrief] = useState("");
  const [options, setOptions] = useState<string[]>([]);
  const [writing, setWriting] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const ageNumber = parseInt(age, 10);
  const ageOk = Number.isFinite(ageNumber) && ageNumber >= 21 && ageNumber <= 80;

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      const resized = await resizeImage(file);
      setPhoto(resized);
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(resized);
      });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const suggest = async () => {
    setError("");
    if (!ageOk) return setError("Enter an age of 21 or older first.");
    if (brief.trim().length < 8) return setError("Describe your idea in a sentence or two first.");
    setWriting(true);
    try {
      const list = await describeCustomCharacter({ brief: brief.trim(), name: name.trim(), age: ageNumber, relation, mood, personality, char_type: type });
      if (!list.length) throw new Error("No suggestions this time. Try rewording your idea.");
      setOptions(list);
    } catch (e) {
      setError(errorMessage(e, "Could not write a description."));
    } finally {
      setWriting(false);
    }
  };

  const save = async () => {
    setError("");
    if (name.trim().length < 2) return setError("Give your character a name.");
    if (!ageOk) return setError("Age has to be 21 or older.");
    if (!relation) return setError("Pick who they are to you.");
    if (!mood) return setError("Pick a mood.");
    if (!personality) return setError("Pick a personality.");
    if (description.trim().length < 12) return setError("Add a short description.");

    setSaving(true);
    try {
      let image = initial?.profile_image ?? "";
      if (photo) image = await uploadCustomCharacterPhoto(photo);
      const saved = await saveCustomCharacter(
        {
          name: name.trim(),
          age: ageNumber,
          relation,
          gender,
          char_type: type,
          description: description.trim(),
          mood,
          personality,
          flirt_level: flirt,
          profile_image: image,
        },
        initial?.character_id,
      );
      setCustoms(initial ? customs.map((c) => (c.character_id === saved.character_id ? saved : c)) : [saved, ...customs]);
      toast.success(initial ? "Character updated." : "Character created.");
      router.replace("/create");
    } catch (e) {
      setError(errorMessage(e, "Could not save the character."));
    } finally {
      setSaving(false);
    }
  };

  const shownImage = preview || initial?.profile_image || "";
  const level = FLIRT_LEVELS.find((l) => l.level === flirt) ?? FLIRT_LEVELS[2];

  return (
    <div className="space-y-4 pb-4">
      <Section title="Photo" hint="Optional. A clear face photo works best.">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="relative size-24 shrink-0 overflow-hidden rounded-3xl border border-dashed border-line-strong bg-surface-2 transition-colors hover:border-accent/60"
            aria-label="Choose a photo"
          >
            {shownImage ? (
              <CharImage raw={Boolean(preview)} src={shownImage} alt="Preview" className="size-full" imgClassName="object-top" />
            ) : (
              <span className="flex size-full items-center justify-center text-ink-3">
                <Camera className="size-7" />
              </span>
            )}
          </button>
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={() => fileInput.current?.click()}>
              {shownImage ? "Change photo" : "Add photo"}
            </Button>
            <p className="mt-2 text-xs text-ink-3">JPG or PNG. We shrink it for you.</p>
          </div>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
        </div>
      </Section>

      <Section title="The basics">
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aanya" maxLength={30} />
          </Field>
          <Field label="Age" hint="21 or older">
            <Input value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" placeholder="24" />
          </Field>
        </div>
        <Field label="Gender">
          <Segmented value={gender} onChange={setGender} options={GENDERS.map((g) => ({ value: g, label: g }))} className="w-full" />
        </Field>
        <Field label="Format" hint={type === "roleplay" ? "A normal chat with this person." : "A story you play through, scene by scene."}>
          <Segmented
            value={type}
            onChange={setType}
            options={[
              { value: "roleplay", label: "Chat" },
              { value: "scenario", label: "Scene" },
            ]}
            className="w-full"
          />
        </Field>
      </Section>

      <Section title="Who are they to you?">
        <div className="flex flex-wrap gap-2">
          {RELATIONS.map((item) => (
            <Chip key={item} type="button" active={relation === item} onClick={() => setRelation(item)}>
              {item}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Mood and personality">
        <div>
          <p className="mb-2 text-[13px] font-semibold">Mood</p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((item) => (
              <Chip key={item} type="button" active={mood === item} onClick={() => setMood(item)}>
                {item}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-semibold">Personality</p>
          <div className="flex flex-wrap gap-2">
            {PERSONALITIES.map((item) => (
              <Chip key={item} type="button" active={personality === item} onClick={() => setPersonality(item)}>
                {item}
              </Chip>
            ))}
          </div>
        </div>
      </Section>

      <Section title="How flirty?" hint={level.hint}>
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-[15px] font-bold">{level.title}</span>
            <span className="text-sm text-ink-3">{flirt} / 6</span>
          </div>
          <input
            type="range"
            min={1}
            max={6}
            step={1}
            value={flirt}
            onChange={(e) => setFlirt(Number(e.target.value))}
            aria-label="Flirt level"
            className="h-2 w-full cursor-pointer accent-accent"
          />
        </div>
      </Section>

      <Section title="Description" hint="Who they are, how they talk, what they like. This shapes every reply.">
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Write it yourself or let us draft it from your idea below."
          rows={5}
          maxLength={900}
        />
        <div className="rounded-2xl border border-line bg-surface-2 p-4">
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
            <Sparkles className="size-4 text-accent-soft" /> Write it for me
          </p>
          <Input value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="A shy librarian who opens up slowly" maxLength={200} />
          <Button type="button" variant="soft" size="sm" className="mt-3" loading={writing} onClick={suggest}>
            Suggest descriptions
          </Button>
          {options.length ? (
            <div className="mt-4 space-y-2.5">
              {options.map((option) => {
                const active = description.trim() === option.trim();
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDescription(option)}
                    className={cn(
                      "relative w-full rounded-2xl border p-3.5 pr-9 text-left text-[13px] leading-relaxed transition-colors",
                      active ? "border-accent bg-accent/10 text-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong",
                    )}
                  >
                    {option}
                    {active ? <Check className="absolute top-3.5 right-3 size-4 text-accent" strokeWidth={3} /> : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </Section>

      {error ? (
        <p role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-bg/92 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur-xl md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
        <Button size="lg" block loading={saving} onClick={save}>
          {initial ? "Save changes" : "Create character"}
        </Button>
      </div>
    </div>
  );
}
