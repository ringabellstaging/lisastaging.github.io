"use client";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import ProjectLink from "./ProjectLink";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  Map as MapIcon,
  Maximize2,
  Pause,
  Play,
} from "lucide-react";
import type { ProjectSummary } from "@/lib/projects";
import {
  cityLabel,
  localizedPath,
  photoAlt,
  translator,
  type Locale,
} from "@/lib/i18n";

const ProjectMap = dynamic(() => import("./ProjectMap"), {
  ssr: false,
  loading: () => (
    <div className="map-placeholder" aria-busy="true">
      <MapIcon size={30} />
    </div>
  ),
});
class MapBoundary extends Component<
  { children: ReactNode; locale: Locale },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="map-placeholder">
        {translator(this.props.locale)(
          "The map is unavailable. You can still explore every project in the list.",
          "地图暂时不可用，您仍可通过列表浏览全部案例。",
          "地圖暫時不可用，您仍可通過列表瀏覽全部案例。",
        )}
      </div>
    ) : (
      this.props.children
    );
  }
}
// Visit each project's nearest unvisited neighbour, so the tour moves in
// short hops instead of crossing the region on every step.
function tourOrder(projects: ProjectSummary[]) {
  const rest = [...projects];
  const tour = rest.splice(0, 1);
  while (rest.length) {
    const from = tour[tour.length - 1];
    let nearest = 0;
    let shortest = Infinity;
    rest.forEach((project, index) => {
      // 0.72 is roughly cos(44°): a degree of longitude is shorter here.
      const distance =
        (project.latitude - from.latitude) ** 2 +
        ((project.longitude - from.longitude) * 0.72) ** 2;
      if (distance < shortest) {
        shortest = distance;
        nearest = index;
      }
    });
    tour.push(...rest.splice(nearest, 1));
  }
  return tour;
}
export default function ProjectExplorer({
  projects,
  locale = "en",
}: {
  projects: ProjectSummary[];
  locale?: Locale;
}) {
  const [city, setCity] = useState("All locations");
  const t = translator(locale);
  const href = (path: string) => localizedPath(path, locale);
  // The project the map is focused on. Empty shows the whole area.
  const [focusId, setFocusId] = useState("");
  const [view, setView] = useState<"map" | "list">("map");
  const [ready, setReady] = useState(false);
  const [limit, setLimit] = useState(9);
  // The tour runs only while the visitor has not taken over, the section is
  // on screen, the tab is visible and the pointer is not resting on it.
  const [canPlay, setCanPlay] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const reducedMotion = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const cities = [...new Set(projects.map((project) => project.city))].sort();
  const filtered = useMemo(
    () =>
      city === "All locations"
        ? projects
        : projects.filter((project) => project.city === city),
    [city, projects],
  );
  const tour = useMemo(() => tourOrder(filtered), [filtered]);
  const at = Math.max(
    0,
    tour.findIndex((project) => project.id === focusId),
  );
  const current = tour[at];
  const next = tour[(at + 1) % tour.length];
  // Keep the previous photo underneath while the new one fades in.
  const [shown, setShown] = useState<{ id?: string; before?: string }>({
    id: current?.id,
  });
  if (current && shown.id !== current.id)
    setShown({ id: current.id, before: shown.id });
  // The page order keeps these images in place, so their fades are not reset.
  const photos = projects.filter(
    (project) =>
      project.id === current?.id ||
      project.id === next?.id ||
      project.id === shown.before,
  );
  const pause = useCallback(() => setPlaying(false), []);
  const pick = useCallback((id: string) => {
    setPlaying(false);
    setFocusId(id);
  }, []);
  const step = (change: number) =>
    pick(tour[(at + change + tour.length) % tour.length].id);
  // The first automatic step flies in to the project already in the photo.
  const advance = () => setFocusId(focusId ? next.id : current.id);
  const hold = (event: PointerEvent, on: boolean) => {
    if (event.pointerType === "mouse") setHeld(on);
  };
  const running =
    canPlay &&
    playing &&
    !held &&
    inView &&
    tabVisible &&
    ready &&
    view === "map" &&
    tour.length > 1;
  useEffect(() => {
    reducedMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const saveData = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData;
    // The tour is driven by an animation, which reduced motion switches off.
    setCanPlay(!reducedMotion.current);
    setPlaying(!reducedMotion.current && !saveData);
    const onVisibility = () =>
      setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  useEffect(() => {
    const mount = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          mount.disconnect();
        }
      },
      { rootMargin: "0px", threshold: 0.05 },
    );
    const watch = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.35 },
    );
    if (root.current) mount.observe(root.current);
    if (body.current) watch.observe(body.current);
    return () => {
      mount.disconnect();
      watch.disconnect();
    };
  }, []);
  // Keep the current thumbnail in the middle of the strip.
  useEffect(() => {
    const thumb = strip.current?.querySelector<HTMLElement>(
      '[aria-current="true"]',
    );
    if (strip.current && thumb)
      strip.current.scrollTo({
        left:
          thumb.offsetLeft -
          (strip.current.clientWidth - thumb.clientWidth) / 2,
        behavior: reducedMotion.current ? "auto" : "smooth",
      });
  }, [current?.id, view]);
  return (
    <div ref={root} className="project-explorer">
      <div className="explorer-toolbar">
        <label htmlFor="city-filter">
          <MapPin size={17} />{" "}
          {t("Explore by location", "按城市浏览", "按城市瀏覽")}{" "}
          <select
            id="city-filter"
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              setLimit(9);
              setFocusId("");
            }}
          >
            <option value="All locations">
              {t("All locations", "全部城市", "全部城市")}
            </option>
            {cities.map((name) => (
              <option key={name} value={name}>
                {cityLabel(name, locale)}
              </option>
            ))}
          </select>
        </label>
        <span aria-live="polite">
          {t(
            `${filtered.length} projects`,
            `${filtered.length} 个案例`,
            `${filtered.length} 個案例`,
          )}
        </span>
        <div
          className="view-switch"
          role="group"
          aria-label={t("Project view", "案例显示方式", "案例顯示方式")}
        >
          <button
            type="button"
            aria-pressed={view === "map"}
            onClick={() => {
              setView("map");
              setHeld(false);
            }}
          >
            <MapIcon size={16} /> {t("Map", "地图", "地圖")}
          </button>
          <button
            type="button"
            aria-pressed={view === "list"}
            onClick={() => {
              setView("list");
              setHeld(false);
            }}
          >
            <List size={16} /> {t("List", "列表", "列表")}
          </button>
        </div>
      </div>
      <div ref={body} className={`explorer-body view-${view}`}>
        <div
          className="explorer-map"
          onPointerEnter={(event) => hold(event, true)}
          onPointerLeave={(event) => hold(event, false)}
        >
          <MapBoundary locale={locale}>
            {ready ? (
              <ProjectMap
                projects={filtered}
                locale={locale}
                focusId={focusId || undefined}
                activeId={current?.id}
                onSelect={pick}
                onUserMove={pause}
              />
            ) : (
              <div className="map-placeholder">
                <MapIcon size={30} />
                <span>
                  {t(
                    "Explore our neighbourhoods",
                    "探索身边的案例",
                    "探索身邊的案例",
                  )}
                </span>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => setReady(true)}
                >
                  {t("Load interactive map", "加载互动地图", "加載互動地圖")}{" "}
                  <ArrowUpRight size={16} />
                </button>
              </div>
            )}
          </MapBoundary>
          {ready && focusId && (
            <button
              type="button"
              className="map-reset"
              onClick={() => {
                setPlaying(false);
                setFocusId("");
              }}
            >
              <Maximize2 size={13} />{" "}
              {t("All projects", "全部案例", "全部案例")}
            </button>
          )}
        </div>
        {current && (
          <div
            className="explorer-spotlight"
            role="group"
            aria-label={t(
              "Project on the map",
              "地图中的案例",
              "地圖中的案例",
            )}
          >
            <ProjectLink
              className="spot-photo"
              href={href(`/${current.id}`)}
              prefetchOnView
              onPointerEnter={(event: PointerEvent) => hold(event, true)}
              onPointerLeave={(event: PointerEvent) => hold(event, false)}
            >
              {photos.map((project) => (
                <Image
                  key={project.id}
                  className={
                    project.id === current.id
                      ? "is-active"
                      : project.id === shown.before
                        ? "is-before"
                        : undefined
                  }
                  src={project.cover.src}
                  alt={
                    project.id === current.id
                      ? photoAlt(project.cover.alt, locale)
                      : ""
                  }
                  fill
                  sizes="(max-width: 800px) 100vw, 640px"
                  quality={75}
                />
              ))}
              <span className="spot-shade" />
              <span
                key={current.id}
                className="spot-caption"
                aria-live={playing ? "off" : "polite"}
              >
                <small className="eyebrow">
                  {t("ON THE MAP", "地图中的案例", "地圖中的案例")} ·{" "}
                  {cityLabel(current.city, locale)}
                </small>
                <strong>{current.title}</strong>
                <span>
                  {t("Explore this project", "了解这个案例", "瞭解這個案例")}{" "}
                  <ArrowUpRight size={15} />
                </span>
              </span>
            </ProjectLink>
            <div className="spot-controls">
              <span className="spot-progress" aria-hidden="true">
                {canPlay && playing && (
                  <i
                    key={focusId || "all"}
                    className={focusId ? undefined : "is-short"}
                    data-running={running}
                    onAnimationEnd={advance}
                  />
                )}
              </span>
              <button
                type="button"
                aria-label={t("Previous project", "上一个案例", "上一個案例")}
                onClick={() => step(-1)}
              >
                <ChevronLeft size={18} />
              </button>
              {canPlay && tour.length > 1 && (
                <button
                  type="button"
                  aria-label={
                    playing
                      ? t("Pause the tour", "暂停自动播放", "暫停自動播放")
                      : t("Play the tour", "自动播放", "自動播放")
                  }
                  onClick={() => setPlaying(!playing)}
                >
                  {playing ? <Pause size={15} /> : <Play size={15} />}
                </button>
              )}
              <button
                type="button"
                aria-label={t("Next project", "下一个案例", "下一個案例")}
                onClick={() => step(1)}
              >
                <ChevronRight size={18} />
              </button>
              <span className="spot-count">
                {String(at + 1).padStart(2, "0")}
                <em> / {String(tour.length).padStart(2, "0")}</em>
              </span>
            </div>
            <div ref={strip} className="spot-strip">
              {tour.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  aria-current={project.id === current.id}
                  aria-label={t(
                    `Show ${project.title} on map`,
                    `在地图上显示 ${project.title}`,
                    `在地圖上顯示 ${project.title}`,
                  )}
                  title={`${project.title} · ${cityLabel(project.city, locale)}`}
                  onClick={() => pick(project.id)}
                >
                  <Image
                    src={project.cover.src}
                    alt=""
                    width={96}
                    height={72}
                    sizes="96px"
                    quality={65}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="explorer-list">
          <div className="project-list-scroll">
            {filtered.slice(0, limit).map((project) => (
              <article
                key={project.id}
                className={
                  current?.id === project.id
                    ? "map-list-item selected"
                    : "map-list-item"
                }
              >
                <Image
                  src={project.cover.src}
                  alt={photoAlt(project.cover.alt, locale)}
                  width={96}
                  height={80}
                  sizes="96px"
                  quality={65}
                />
                <div>
                  <small>{cityLabel(project.city, locale)}</small>
                  <ProjectLink href={href(`/${project.id}`)}>
                    {project.title} <ArrowUpRight size={13} />
                  </ProjectLink>
                  <button
                    type="button"
                    aria-label={t(
                      `Show ${project.title} on map`,
                      `在地图上显示 ${project.title}`,
                      `在地圖上顯示 ${project.title}`,
                    )}
                    onClick={() => {
                      pick(project.id);
                      setView("map");
                      setHeld(false);
                    }}
                  >
                    {t("Show on map", "在地图上查看", "在地圖上查看")}
                  </button>
                </div>
              </article>
            ))}
            {limit < filtered.length && (
              <button
                type="button"
                className="load-more"
                onClick={() => setLimit(limit + 9)}
              >
                {t(
                  `Show more projects (${filtered.length - limit} more)`,
                  `查看更多案例（还有 ${filtered.length - limit} 个）`,
                  `查看更多案例（還有 ${filtered.length - limit} 個）`,
                )}
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="map-note">
        {t(
          "Locations are approximate. Full property addresses are kept private.",
          "地图仅展示大致位置，完整房屋地址不公开。",
          "地圖僅展示大致位置，完整房屋地址不公開。",
        )}
      </p>
    </div>
  );
}
