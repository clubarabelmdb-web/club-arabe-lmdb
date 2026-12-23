"use client";

import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import {
  libellesStatutCarte,
  type DonneesCarteMembre,
  type StatutCarteMembre,
} from "@/lib/memberCards";

const dimensionsCarte = { width: 85.6, height: 53.98 } as const;

function chargerImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Impossible de préparer les deux faces de la carte."));
    image.src = source;
  });
}

export default function MemberCard({
  membre,
  statutCarte,
}: {
  membre: DonneesCarteMembre;
  statutCarte: StatutCarteMembre;
}) {
  const rectoRef = useRef<HTMLDivElement>(null);
  const versoRef = useRef<HTMLDivElement>(null);
  const [telechargement, setTelechargement] = useState<"pdf" | "png" | null>(null);
  const [message, setMessage] = useState("");

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://club-arabe-lmdb.vercel.app"
  ).replace(/\/+$/, "");
  const urlVerification = `${siteUrl}/verification-membre/${membre.verification_token}`;
  const initiales = `${membre.prenom.charAt(0)}${membre.nom.charAt(0)}`.toLocaleUpperCase("fr-FR");
  const codeStatut = statutCarte === "actif"
    ? "border-[#0759C7]/15 bg-[#0759C7]/10 text-[#0759C7]"
    : "border-red-200 bg-red-50 text-red-700";

  async function capturerLesDeuxFaces() {
    if (!rectoRef.current || !versoRef.current) {
      throw new Error("Les faces de la carte ne sont pas prêtes.");
    }
    await document.fonts.ready;
    const options = { pixelRatio: 3, cacheBust: true, backgroundColor: "#FFFFFF" };
    const [recto, verso] = await Promise.all([
      toPng(rectoRef.current, options),
      toPng(versoRef.current, options),
    ]);
    return [recto, verso] as const;
  }

  async function telechargerPdf() {
    setMessage("");
    setTelechargement("pdf");
    try {
      const [recto, verso] = await capturerLesDeuxFaces();
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [dimensionsCarte.width, dimensionsCarte.height],
        compress: true,
      });
      pdf.addImage(recto, "PNG", 0, 0, dimensionsCarte.width, dimensionsCarte.height);
      pdf.addPage([dimensionsCarte.width, dimensionsCarte.height], "landscape");
      pdf.addImage(verso, "PNG", 0, 0, dimensionsCarte.width, dimensionsCarte.height);
      pdf.save(`carte-${membre.numero_membre}.pdf`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Le PDF n’a pas pu être créé.");
    } finally {
      setTelechargement(null);
    }
  }

  async function telechargerPng() {
    setMessage("");
    setTelechargement("png");
    let url: string | null = null;
    try {
      const [rectoData, versoData] = await capturerLesDeuxFaces();
      const [recto, verso] = await Promise.all([
        chargerImage(rectoData),
        chargerImage(versoData),
      ]);
      const canvas = document.createElement("canvas");
      canvas.width = recto.naturalWidth + verso.naturalWidth;
      canvas.height = Math.max(recto.naturalHeight, verso.naturalHeight);
      const contexte = canvas.getContext("2d");
      if (!contexte) throw new Error("Le navigateur ne permet pas de créer l’image.");
      contexte.fillStyle = "#FFFFFF";
      contexte.fillRect(0, 0, canvas.width, canvas.height);
      contexte.drawImage(recto, 0, 0);
      contexte.drawImage(verso, recto.naturalWidth, 0);

      const image = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!image) throw new Error("La carte n’a pas pu être convertie en PNG.");
      url = URL.createObjectURL(image);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = `carte-${membre.numero_membre}-recto-verso.png`;
      lien.click();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "L’image n’a pas pu être créée.");
    } finally {
      if (url) URL.revokeObjectURL(url);
      setTelechargement(null);
    }
  }

  return (
    <section id="carte-membre" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#0759C7]">
            Carte officielle de membre
          </p>
          <h2 className="mb-0 font-display text-2xl text-[#073477]">Ta carte du club</h2>
        </div>
        <a
          href="#carte-membre-recto"
          className="rounded-full bg-[#073477] px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white no-underline transition hover:bg-[#0759C7]"
        >
          Voir ma carte
        </a>
      </div>

      <div className="space-y-5">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#6b7f99]">Recto</p>
          <article
            id="carte-membre-recto"
            ref={rectoRef}
            className="relative mx-auto aspect-[856/540] w-full max-w-[650px] overflow-hidden rounded-[22px] border border-[#0759C7]/15 bg-white font-body text-[#073477] shadow-[0_20px_55px_rgba(7,52,119,0.16)]"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(0,185,241,0.17),transparent_38%),linear-gradient(135deg,#FFFFFF_0%,#F5FBFF_100%)]" />
            <div className="absolute -right-[12%] -top-[58%] h-[110%] w-[55%] rounded-full border border-[#00B9F1]/15" />
            <div className="absolute -right-[8%] -top-[48%] h-[100%] w-[48%] rounded-full border border-[#0759C7]/10" />

            <header className="relative flex h-[23%] items-center gap-[2.4%] border-b border-[#0759C7]/10 px-[4%]">
              {/* Original supplied club logo; do not recreate or alter. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo.png" alt="Logo original du Club Arabe" className="h-[78%] w-auto rounded-full object-contain" />
              <div className="min-w-0 flex-1">
                <p className="mb-0 font-display text-[clamp(12px,2.1vw,20px)] font-bold leading-tight text-[#073477]">
                  CLUB ARABE
                </p>
                <p className="mb-0 text-[clamp(7px,1.15vw,11px)] font-bold uppercase leading-tight tracking-[0.08em] text-[#0759C7]">
                  Lycée Maba Diakhou Ba
                </p>
                <p className="mb-0 text-[clamp(7px,1.05vw,10px)] leading-tight text-[#526b88]">
                  Nioro du Rip · Carte officielle de membre
                </p>
              </div>
              <span className="rounded-full bg-[#0759C7] px-[2.2%] py-[1.4%] text-[clamp(6px,0.95vw,9px)] font-bold uppercase tracking-[0.06em] text-white">
                Membre
              </span>
            </header>

            <div className="relative flex h-[49%] items-center gap-[3%] px-[4%] py-[2%]">
              <div className="grid h-[82%] w-[19%] shrink-0 place-items-center overflow-hidden rounded-[18%] border-2 border-white bg-[#E8F7FD] shadow-[0_6px_18px_rgba(7,52,119,0.15)] ring-1 ring-[#00B9F1]/30">
                {membre.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={membre.photo_url} alt={`${membre.prenom} ${membre.nom}`} crossOrigin="anonymous" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-display text-[clamp(20px,5vw,44px)] font-bold text-[#0759C7]">{initiales}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="mb-[1%] text-[clamp(6px,0.95vw,9px)] font-bold uppercase tracking-[0.14em] text-[#00A9DD]">
                  Identité du membre
                </p>
                <p className="mb-[2%] line-clamp-2 break-words font-display text-[clamp(13px,3vw,27px)] font-bold leading-[1.05] text-[#073477]">
                  {membre.prenom} {membre.nom}
                </p>
                <p className="mb-[2%] truncate font-mono text-[clamp(9px,1.7vw,16px)] font-bold tracking-[0.06em] text-[#0759C7]">
                  {membre.numero_membre}
                </p>
                <span className={`inline-flex rounded-full border px-[3%] py-[1.2%] text-[clamp(6px,0.95vw,9px)] font-bold uppercase ${codeStatut}`}>
                  {libellesStatutCarte[statutCarte]}
                </span>
              </div>

              <div className="flex h-[90%] w-[17%] shrink-0 flex-col items-center justify-center gap-[3%] rounded-xl bg-white/90 p-[1.5%] shadow-[0_5px_18px_rgba(7,52,119,0.08)]">
                <QRCodeSVG value={urlVerification} size={160} level="M" className="h-[72%] w-full" />
                <span className="text-center text-[clamp(5px,0.75vw,7px)] font-bold uppercase leading-tight tracking-wide text-[#526b88]">
                  Vérification sécurisée
                </span>
              </div>
            </div>

            <footer className="relative grid h-[28%] grid-cols-2 gap-x-[4%] gap-y-[5%] border-t border-[#0759C7]/10 bg-[#F1FAFE] px-[4%] py-[2.5%] text-[clamp(6px,0.9vw,9px)] leading-tight">
              <p className="mb-0 min-w-0 truncate"><strong className="text-[#073477]">Classe :</strong> {membre.classe}</p>
              <p className="mb-0 min-w-0 truncate"><strong className="text-[#073477]">Année :</strong> {membre.annee_scolaire}</p>
              <p className="mb-0 min-w-0 truncate"><strong className="text-[#073477]">E-mail :</strong> {membre.email}</p>
              <p className="mb-0 min-w-0 truncate"><strong className="text-[#073477]">Téléphone :</strong> {membre.telephone}</p>
            </footer>
          </article>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-[#6b7f99]">Verso</p>
          <article
            id="carte-membre-verso"
            ref={versoRef}
            className="relative mx-auto flex aspect-[856/540] w-full max-w-[650px] flex-col overflow-hidden rounded-[22px] border border-[#0759C7]/15 bg-white p-[5%] text-[#073477] shadow-[0_20px_55px_rgba(7,52,119,0.16)]"
          >
            <div className="absolute inset-0 bg-[linear-gradient(135deg,#FFFFFF_0%,#EFFAFF_70%,#DDF6FF_100%)]" />
            <div className="absolute -left-[12%] -top-[72%] h-[120%] w-[55%] rounded-full border border-[#00B9F1]/15" />
            <div className="relative flex items-center gap-[2.5%] border-b border-[#0759C7]/10 pb-[2.5%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo.png" alt="Logo original du Club Arabe" className="h-[clamp(32px,8vw,60px)] w-auto rounded-full object-contain" />
              <div className="min-w-0 flex-1">
                <p className="mb-0 font-display text-[clamp(12px,2vw,19px)] font-bold leading-tight text-[#073477]">CLUB ARABE</p>
                <p className="mb-0 text-[clamp(7px,1.05vw,10px)] font-semibold uppercase tracking-wide text-[#0759C7]">Lycée Maba Diakhou Ba · Nioro du Rip</p>
              </div>
              <QRCodeSVG value={urlVerification} size={120} level="M" className="h-[clamp(36px,8vw,66px)] w-[clamp(36px,8vw,66px)] rounded-md bg-white p-1" />
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col justify-center py-[2%]">
              <p className="mb-[1%] text-[clamp(8px,1.2vw,12px)] font-bold uppercase tracking-[0.12em] text-[#0759C7]">
                Notre engagement
              </p>
              <p className="mb-[2%] max-w-[78%] text-[clamp(7px,1.05vw,10px)] leading-[1.5] text-[#405b7a]">
                Le Club Arabe promeut l’apprentissage des langues, la découverte des cultures,
                le dialogue et les activités éducatives au sein du lycée.
              </p>
              <p dir="rtl" lang="ar" className="mb-[2%] font-display text-[clamp(16px,3vw,28px)] leading-none text-[#0759C7]">
                الوحدة هي القوة
              </p>
              <p className="mb-0 text-[clamp(6px,0.95vw,9px)] font-bold uppercase tracking-[0.12em] text-[#526b88]">
                Carte personnelle et non transférable
              </p>
            </div>

            <div className="relative flex items-center justify-between border-t border-[#0759C7]/10 pt-[2%] text-[clamp(6px,0.9vw,9px)] text-[#526b88]">
              <span>{membre.numero_membre} · {libellesStatutCarte[statutCarte].toUpperCase()}</span>
              <span className="max-w-[52%] truncate">{siteUrl.replace(/^https?:\/\//, "")}</span>
            </div>
          </article>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={telechargerPdf}
          disabled={telechargement !== null}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#073477] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0759C7] disabled:cursor-wait disabled:opacity-60"
        >
          {telechargement === "pdf" ? "Préparation du PDF…" : "Télécharger en PDF"}
        </button>
        <button
          type="button"
          onClick={telechargerPng}
          disabled={telechargement !== null}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#0759C7]/25 bg-white px-5 py-2.5 text-sm font-bold text-[#073477] transition hover:border-[#0759C7] hover:bg-[#F1FAFE] disabled:cursor-wait disabled:opacity-60"
        >
          {telechargement === "png" ? "Préparation de l’image…" : "Télécharger en image"}
        </button>
      </div>

      {message && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </p>
      )}
    </section>
  );
}
