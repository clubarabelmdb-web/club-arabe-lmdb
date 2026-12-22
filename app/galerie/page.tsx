"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabaseClient";

type Photo = { id: string; url: string; legende: string | null };
type Album = { id: string; titre: string; description: string | null; photos: Photo[] };

export default function GaleriePage() {
  const supabase = createClient();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [albumOuvert, setAlbumOuvert] = useState<string | null>(null);

  useEffect(() => {
    chargerAlbums();
  }, []);

  async function chargerAlbums() {
    const { data: albumsData } = await supabase
      .from("albums")
      .select("id, titre, description")
      .order("cree_le", { ascending: false });
    if (!albumsData) return setAlbums([]);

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

  return (
    <main>
      <section className="bg-[linear-gradient(135deg,#fafdff_0%,#edf8ff_100%)] py-16 md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-electric">Souvenirs du club</p>
          <h1 className="mb-0 text-[clamp(2.5rem,7vw,4.5rem)] leading-tight">Galerie</h1>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          {albums.length === 0 ? (
            <div className="rounded-[28px] border border-blueclubLight bg-white p-10 text-center text-[#335A98] shadow-soft">
              Aucun album pour le moment.
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {albums.map((album) => (
                <article key={album.id} className="overflow-hidden rounded-[24px] border border-blueclubLight bg-white shadow-soft">
                  {album.photos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={album.photos[0].url} alt={album.titre} className="h-64 w-full object-cover" />
                  ) : (
                    <div className="grid h-64 place-items-center bg-blueclubLight/50 text-sm font-semibold text-[#335A98]">Album sans photo</div>
                  )}
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="mb-2 text-xl">{album.titre}</h2>
                        {album.description && <p className="mb-0 text-[#335A98]">{album.description}</p>}
                      </div>
                      <button
                        type="button"
                        className="shrink-0 rounded-full border border-blueclubLight px-4 py-2 text-sm font-semibold text-navyclub transition hover:border-electric hover:text-electric"
                        onClick={() => setAlbumOuvert(albumOuvert === album.id ? null : album.id)}
                      >
                        {albumOuvert === album.id ? "Fermer" : "Voir"}
                      </button>
                    </div>
                    {albumOuvert === album.id && album.photos.length > 0 && (
                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {album.photos.map((photo) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={photo.id} src={photo.url} alt={photo.legende ?? album.titre} className="aspect-square w-full rounded-xl object-cover" />
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
