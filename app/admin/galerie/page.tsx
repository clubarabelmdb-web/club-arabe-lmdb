"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabaseClient";

type Photo = {
  id: string;
  url: string;
  legende: string | null;
};

type Album = {
  id: string;
  titre: string;
  description: string | null;
  photos: Photo[];
};

function cheminDepuisUrl(url: string): string | null {
  try {
    const marqueur = "/storage/v1/object/public/galerie/";
    const index = url.indexOf(marqueur);
    if (index === -1) return null;
    return decodeURIComponent(url.slice(index + marqueur.length).split("?")[0]);
  } catch {
    return null;
  }
}

export default function GaleriAdmin() {
  const router = useRouter();
  const supabase = createClient();

  const [pret, setPret] = useState(false);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [albumOuvert, setAlbumOuvert] = useState<string | null>(null);
  const [nouveauTitre, setNouveauTitre] = useState("");
  const [nouvelleDescription, setNouvelleDescription] = useState("");
  const [creation, setCreation] = useState(false);
  const [uploadEnCours, setUploadEnCours] = useState<string | null>(null);
  const [photoSelectionnee, setPhotoSelectionnee] = useState<Photo | null>(null);
  const [imagesEnErreur, setImagesEnErreur] = useState<Set<string>>(new Set());
  const [albumModifie, setAlbumModifie] = useState<string | null>(null);
  const [titreModifie, setTitreModifie] = useState("");
  const [descriptionModifiee, setDescriptionModifiee] = useState("");
  const [modificationEnCours, setModificationEnCours] = useState(false);

  useEffect(() => {
    verifierAccesEtCharger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verifierAccesEtCharger() {
    const { data: session } = await supabase.auth.getUser();
    if (!session.user) {
      router.push("/admin");
      return;
    }
    const { data: admin } = await supabase
      .from("administrateurs")
      .select("id")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (!admin) {
      router.push("/admin");
      return;
    }

    await chargerAlbums();
    setPret(true);
  }

  async function chargerAlbums() {
    const { data: albumsData, error: albumsError } = await supabase
      .from("albums")
      .select("id, titre, description")
      .order("cree_le", { ascending: false });

    if (albumsError) {
      console.error("Impossible de charger les albums :", albumsError);
      setAlbums([]);
      return;
    }

    if (!albumsData) {
      setAlbums([]);
      return;
    }

    const albumsAvecPhotos = await Promise.all(
      albumsData.map(async (album) => {
        const { data: photos } = await supabase
          .from("photos")
          .select("id, url, legende")
          .eq("album_id", album.id)
          .order("ajoutee_le", { ascending: false });
        return { ...album, photos: photos ?? [] };
      })
    );

    setAlbums(albumsAvecPhotos);
  }

  async function creerAlbum(e: React.FormEvent) {
    e.preventDefault();
    if (!nouveauTitre.trim()) return;
    setCreation(true);

    const { error } = await supabase.from("albums").insert({
      titre: nouveauTitre.trim(),
      description: nouvelleDescription.trim() || null,
    });

    if (error) alert("Erreur : " + error.message);
    setNouveauTitre("");
    setNouvelleDescription("");
    await chargerAlbums();
    setCreation(false);
  }

  function commencerModification(album: Album) {
    setAlbumModifie(album.id);
    setTitreModifie(album.titre);
    setDescriptionModifiee(album.description ?? "");
  }

  function annulerModification() {
    setAlbumModifie(null);
    setTitreModifie("");
    setDescriptionModifiee("");
  }

  async function enregistrerModification(e: React.FormEvent, albumId: string) {
    e.preventDefault();
    if (!titreModifie.trim()) return;
    setModificationEnCours(true);

    const { error } = await supabase
      .from("albums")
      .update({
        titre: titreModifie.trim(),
        description: descriptionModifiee.trim() || null,
      })
      .eq("id", albumId);

    setModificationEnCours(false);
    if (error) {
      alert("Erreur lors de la modification : " + error.message);
      return;
    }

    annulerModification();
    await chargerAlbums();
  }

  async function supprimerAlbum(id: string, titre: string) {
    const confirmation = window.confirm(
      `Supprimer l'album "${titre}" et toutes ses photos ? Cette action est irréversible.`
    );
    if (!confirmation) return;

    const { data: photos } = await supabase
      .from("photos")
      .select("url")
      .eq("album_id", id);
    const chemins = (photos ?? [])
      .map((photo) => cheminDepuisUrl(photo.url))
      .filter((chemin): chemin is string => Boolean(chemin));
    if (chemins.length > 0) {
      const { error: stockageError } = await supabase.storage.from("galerie").remove(chemins);
      if (stockageError) alert("Erreur lors de la suppression des fichiers : " + stockageError.message);
    }

    const { error } = await supabase.from("albums").delete().eq("id", id);
    if (error) alert("Erreur : " + error.message);
    await chargerAlbums();
  }

  async function ajouterPhotos(albumId: string, files: FileList) {
    setUploadEnCours(albumId);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          throw new Error(`${file.name} n'est pas une image.`);
        }
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`${file.name} dépasse la taille maximale de 10 Mo.`);
        }
        const extension = file.name.includes(".") ? file.name.split(".").pop()?.toLowerCase() : "jpg";
        const nom = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension ?? "jpg"}`;
        const chemin = `${albumId}/${nom}`;
        const { error: uploadError } = await supabase.storage
          .from("galerie")
          .upload(chemin, file, { contentType: file.type, cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from("galerie").getPublicUrl(chemin);

        const { error: insertError } = await supabase.from("photos").insert({
          album_id: albumId,
          url: data.publicUrl,
        });
        if (insertError) throw insertError;
      }

      await chargerAlbums();
    } catch (err: unknown) {
      alert("Erreur lors de l'ajout d'une photo : " + (err instanceof Error ? err.message : "Erreur inconnue"));
    }
    setUploadEnCours(null);
  }

  async function supprimerPhoto(photo: Photo) {
    const chemin = cheminDepuisUrl(photo.url);
    if (chemin) {
      const { error: stockageError } = await supabase.storage.from("galerie").remove([chemin]);
      if (stockageError) {
        alert("Erreur lors de la suppression du fichier : " + stockageError.message);
        return;
      }
    }

    const { error } = await supabase.from("photos").delete().eq("id", photo.id);
    if (error) alert("Erreur : " + error.message);
    await chargerAlbums();
  }

  if (!pret) {
    return (
      <main className="container section">
        <p>Vérification des accès...</p>
      </main>
    );
  }

  return (
    <main>
      <section className="section" style={{ paddingBottom: 24 }}>
        <div className="container">
          <Link href="/admin/dashboard" style={{ color: "var(--electric)", fontSize: "0.95rem" }}>
            ← Retour au tableau de bord
          </Link>
          <p className="eyebrow-line" style={{ marginTop: 16 }}>
            Espace administrateur
          </p>
          <h1 style={{ fontSize: "1.9rem" }}>Gérer la galerie</h1>
        </div>
      </section>

      {/* CRÉER UN ALBUM */}
      <section className="container">
        <form onSubmit={creerAlbum} className="card">
          <h2 style={{ fontSize: "1.15rem", marginBottom: 16 }}>Créer un nouvel album</h2>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="titre">Titre de l'album</label>
              <input
                id="titre"
                value={nouveauTitre}
                onChange={(e) => setNouveauTitre(e.target.value)}
                placeholder="ex : Journée Arabe 2026"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="description">Description (facultatif)</label>
              <input
                id="description"
                value={nouvelleDescription}
                onChange={(e) => setNouvelleDescription(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={creation}>
            {creation ? "Création..." : "+ Créer l'album"}
          </button>
        </form>
      </section>

      <section className="section">
        <div className="container">
          {albums.length === 0 ? (
            <p style={{ color: "#335A98" }}>Aucun album pour le moment. Crée le premier ci-dessus.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {albums.map((album) => (
                <div key={album.id} className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                    <div>
                      <h2 style={{ fontSize: "1.1rem", margin: 0 }}>{album.titre}</h2>
                      {album.description && (
                        <p style={{ color: "#335A98", margin: "4px 0 0" }}>{album.description}</p>
                      )}
                      <p style={{ color: "#335A98", margin: "4px 0 0", fontSize: "0.9rem" }}>
                        {album.photos.length} photo{album.photos.length > 1 ? "s" : ""}
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => {
                          if (albumModifie === album.id) annulerModification();
                          else commencerModification(album);
                        }}
                      >
                        {albumModifie === album.id ? "Annuler" : "Modifier"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setAlbumOuvert(albumOuvert === album.id ? null : album.id)}
                      >
                        {albumOuvert === album.id ? "Fermer" : "Voir les photos"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => supprimerAlbum(album.id, album.titre)}
                      >
                        Supprimer l'album
                      </button>
                    </div>
                  </div>

                  {albumModifie === album.id && (
                    <form
                      onSubmit={(event) => enregistrerModification(event, album.id)}
                      className="card"
                      style={{ marginTop: 20, border: "1px solid var(--line)", boxShadow: "none" }}
                    >
                      <h3 style={{ fontSize: "1rem", marginBottom: 16 }}>Modifier l'album</h3>
                      <div className="grid-2">
                        <div className="field">
                          <label htmlFor={`titre-${album.id}`}>Titre de l'album</label>
                          <input
                            id={`titre-${album.id}`}
                            value={titreModifie}
                            onChange={(event) => setTitreModifie(event.target.value)}
                            required
                          />
                        </div>
                        <div className="field">
                          <label htmlFor={`description-${album.id}`}>Description (facultatif)</label>
                          <input
                            id={`description-${album.id}`}
                            value={descriptionModifiee}
                            onChange={(event) => setDescriptionModifiee(event.target.value)}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 10 }}>
                        <button type="submit" className="btn btn-primary" disabled={modificationEnCours}>
                          {modificationEnCours ? "Enregistrement..." : "Enregistrer"}
                        </button>
                        <button type="button" className="btn btn-outline" onClick={annulerModification} disabled={modificationEnCours}>
                          Annuler
                        </button>
                      </div>
                    </form>
                  )}

                  {albumOuvert === album.id && (
                    <div style={{ marginTop: 20, borderTop: "1px solid var(--line)", paddingTop: 20 }}>
                      <label className="btn btn-sky" style={{ cursor: "pointer" }}>
                        {uploadEnCours === album.id ? "Envoi..." : "+ Ajouter des images"}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: "none" }}
                          disabled={uploadEnCours === album.id}
                          onChange={(e) => {
                            const files = e.target.files;
                            if (files && files.length > 0) ajouterPhotos(album.id, files);
                            e.target.value = "";
                          }}
                        />
                      </label>

                      {album.photos.length === 0 ? (
                        <p style={{ color: "#335A98", marginTop: 16 }}>Aucune photo dans cet album.</p>
                      ) : (
                        <div className="grid-4" style={{ marginTop: 16 }}>
                          {album.photos.map((photo) => (
                            <div key={photo.id} style={{ position: "relative" }}>
                              {imagesEnErreur.has(photo.id) ? (
                                <div className="grid aspect-square place-items-center rounded-xl bg-blueclubLight/50 px-3 text-center text-xs font-semibold text-[#335A98]">
                                  Image indisponible
                                </div>
                              ) : (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={photo.url}
                                  alt={photo.legende ?? album.titre}
                                  onClick={() => setPhotoSelectionnee(photo)}
                                  onError={() => setImagesEnErreur((precedent) => new Set(precedent).add(photo.id))}
                                  style={{ width: "100%", aspectRatio: "1", objectFit: "cover", cursor: "pointer", borderRadius: 12 }}
                                />
                              )}
                              <button
                                type="button"
                                onClick={() => supprimerPhoto(photo)}
                                aria-label="Supprimer cette image"
                                style={{
                                  position: "absolute",
                                  top: 6,
                                  right: 6,
                                  background: "rgba(0,49,133,0.75)",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: 3,
                                  padding: "4px 8px",
                                  cursor: "pointer",
                                  fontSize: "0.8rem",
                                }}
                              >
                                Supprimer
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      {photoSelectionnee && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Aperçu de la photo"
          onClick={() => setPhotoSelectionnee(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 50,
            display: "grid",
            placeItems: "center",
            padding: 20,
            background: "rgba(0,31,82,0.92)",
          }}
        >
          <button
            type="button"
            aria-label="Fermer l'aperçu"
            onClick={() => setPhotoSelectionnee(null)}
            style={{
              position: "absolute",
              right: 20,
              top: 20,
              width: 44,
              height: 44,
              border: 0,
              borderRadius: "50%",
              background: "#fff",
              color: "#003185",
              fontSize: 24,
              cursor: "pointer",
            }}
          >
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoSelectionnee.url}
            alt={photoSelectionnee.legende ?? "Photo de la galerie"}
            onClick={(event) => event.stopPropagation()}
            style={{ maxWidth: "92vw", maxHeight: "85vh", borderRadius: 12, objectFit: "contain" }}
          />
        </div>
      )}
    </main>
  );
}