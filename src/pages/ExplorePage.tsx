import type { SubmitEvent } from "react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { loadBuildability } from "../services/buildabilityApi";
import type { BuildabilitySummary } from "../types/inventory";
import "./ExplorePage.css";

interface MissingPartImageProps {
  src: string | null;
  alt: string;
}

type PartView = "missing" | "have" | "all";

function MissingPartImage({ src, alt }: MissingPartImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className="missing-part-image missing-part-image--fallback"
        role="img"
        aria-label={`${alt} image unavailable`}
      >
        Image unavailable
      </div>
    );
  }

  return (
    <img
      className="missing-part-image"
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
    />
  );
}

function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [setInput, setSetInput] = useState(searchParams.get("set") ?? "");
  const [summary, setSummary] = useState<BuildabilitySummary | null>(null);
  const [loadedSet, setLoadedSet] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorSet, setErrorSet] = useState<string | null>(null);
  const [partView, setPartView] = useState<PartView>("missing");
  const { user, isLoading: isAuthLoading } = useAuth();
  const targetSet = searchParams.get("set")?.trim() ?? "";

  useEffect(() => {
    if (!targetSet || isAuthLoading || !user) {
      return;
    }

    let isCurrentRequest = true;

    loadBuildability(targetSet)
      .then((result) => {
        if (isCurrentRequest) {
          setSummary(result);
          setLoadedSet(targetSet);
        }
      })
      .catch((error: unknown) => {
        if (isCurrentRequest) {
          setLoadedSet(null);
          setErrorSet(targetSet);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Buildability is currently unavailable.",
          );
        }
      })
      .finally(() => {
        // The request state is derived from loadedSet and errorSet.
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [isAuthLoading, targetSet, user]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedSet = setInput.trim();

    if (!normalizedSet) {
      setSummary(null);
      setLoadedSet(null);
      setErrorSet(null);
      setErrorMessage("");
      setSearchParams({});
      return;
    }

    setSummary(null);
    setPartView("missing");
    setLoadedSet(null);
    setErrorSet(null);
    setErrorMessage("");
    setSearchParams({ set: normalizedSet });
  }

  const missingParts = summary?.parts.filter((part) => part.missing > 0) ?? [];
  const partsYouHave = summary?.parts.filter((part) => part.available > 0) ?? [];
  const comparisonSummary = summary
    ? summary.requiredPieces === 0
      ? "No inventory data was returned for this set. Try a full set number such as 75280-1."
      : summary.missingPieces === 0
        ? `You can build ${summary.percentage}% of this set. You have all ${summary.requiredPieces} required pieces.`
        : `You can build ${summary.percentage}% of this set. You have ${summary.usedPieces} of ${summary.requiredPieces} required pieces and are missing ${summary.missingPieces} pieces across ${missingParts.length} part types.`
    : "";
  const visibleParts =
    partView === "missing"
      ? missingParts
      : partView === "have"
        ? partsYouHave
        : summary?.parts ?? [];

  const emptyPartViewMessage = {
    missing: "No missing parts were found for this comparison.",
    have: "You do not currently have any of the required parts.",
    all: "No part data was returned for this set.",
  }[partView];
  const isLoading = Boolean(
    targetSet && user && loadedSet !== targetSet && errorSet !== targetSet,
  );

  return (
    <div className="explore-page">
      <section className="explore-intro">
        <p className="eyebrow">Collection builder</p>
        <h2>Explore what you can build</h2>
        <p>
          Enter a set number to compare its required pieces with your
          collection.
        </p>
      </section>

      <section className="explore-search" aria-labelledby="explore-search-title">
        <h2 id="explore-search-title">Check a LEGO set</h2>
        <form className="explore-form" onSubmit={handleSubmit}>
          <label htmlFor="target-set">Set number</label>
          <div className="explore-form-controls">
            <input
              id="target-set"
              type="search"
              placeholder="Example: 75192-1"
              value={setInput}
              onChange={(event) => setSetInput(event.target.value)}
            />
            <button className="button" type="submit">
              Compare
            </button>
          </div>
        </form>
      </section>

      {isAuthLoading && <p>Checking your sign-in...</p>}

      {!isAuthLoading && !user && (
        <p className="explore-message" role="status">
          Sign in to compare a set with your collection.
        </p>
      )}

      {!isAuthLoading && user && !targetSet && (
        <p className="explore-message" role="status">
          Enter a set number above to begin.
        </p>
      )}

      {isLoading && (
        <p className="explore-message" role="status" aria-live="polite">
          Comparing pieces in your collection...
        </p>
      )}

      {errorMessage && errorSet === targetSet && (
        <p className="explore-message explore-error" role="alert">
          {errorMessage}
        </p>
      )}

      {summary && loadedSet === targetSet && !isLoading && errorSet !== targetSet && (
        <section className="comparison-results" aria-live="polite">
          <div className="comparison-heading">
            <div>
              <p className="eyebrow">Set {targetSet}</p>
              <h2>Buildability summary</h2>
            </div>
            <strong className="comparison-percentage">
              {summary.percentage}%
            </strong>
          </div>

          <progress
            max="100"
            value={summary.percentage}
            aria-label={`${summary.percentage}% of set ${targetSet} can be built`}
          />

          <p className="comparison-summary">{comparisonSummary}</p>

          <dl className="comparison-counts">
            <div>
              <dt>Required</dt>
              <dd>{summary.requiredPieces}</dd>
            </div>
            <div>
              <dt>Available</dt>
              <dd>{summary.availablePieces}</dd>
            </div>
            <div>
              <dt>Usable</dt>
              <dd>{summary.usedPieces}</dd>
            </div>
            <div>
              <dt>Missing</dt>
              <dd>{summary.missingPieces}</dd>
            </div>
          </dl>

          <div className="missing-parts">
            <div className="part-view-heading">
              <h3>Set parts</h3>
              <div className="part-view-tabs" role="tablist" aria-label="Part views">
                <button
                  className={partView === "missing" ? "part-view-tab is-active" : "part-view-tab"}
                  type="button"
                  role="tab"
                  aria-selected={partView === "missing"}
                  aria-controls="part-view-panel"
                  onClick={() => setPartView("missing")}
                >
                  Missing Parts
                </button>
                <button
                  className={partView === "have" ? "part-view-tab is-active" : "part-view-tab"}
                  type="button"
                  role="tab"
                  aria-selected={partView === "have"}
                  aria-controls="part-view-panel"
                  onClick={() => setPartView("have")}
                >
                  Parts You Have
                </button>
                <button
                  className={partView === "all" ? "part-view-tab is-active" : "part-view-tab"}
                  type="button"
                  role="tab"
                  aria-selected={partView === "all"}
                  aria-controls="part-view-panel"
                  onClick={() => setPartView("all")}
                >
                  All Parts
                </button>
              </div>
            </div>
            <div id="part-view-panel" role="tabpanel" aria-label={`${partView} parts`}>
            {visibleParts.length === 0 ? (
              <p>{emptyPartViewMessage}</p>
            ) : (
              <ul>
                {visibleParts.map((part) => (
                  <li className="part-row" key={part.key}>
                    <MissingPartImage
                      src={part.partImageUrl}
                      alt={`${part.partName} in ${part.colorName}`}
                    />
                    <div className="missing-part-details">
                      <strong>{part.partName}</strong>
                      <span>
                        Part {part.partNum} · {part.colorName}
                      </span>
                      {part.contributors.length > 0 ? (
                        <details className="part-contributors">
                          <summary>
                            From {part.contributors.length} owned set
                            {part.contributors.length === 1 ? "" : "s"}
                          </summary>
                          <ul>
                            {part.contributors.map((contributor) => (
                              <li key={contributor.setNum}>
                                <span>{contributor.setName}</span>
                                <span>
                                  {contributor.availablePieceQuantity} piece
                                  {contributor.availablePieceQuantity === 1 ? "" : "s"}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : (
                        <span>No matching pieces in your collection.</span>
                      )}
                    </div>
                    <strong>
                      {partView === "missing"
                        ? `${part.missing} missing`
                        : `${part.available} available`}
                    </strong>
                    {part.contributors.length > 0 ? (
                      <details className="part-contributors">
                        <summary>
                          {part.contributors.length} contributing{" "}
                          {part.contributors.length === 1 ? "set" : "sets"}
                        </summary>
                        <ul className="contributor-list">
                          {part.contributors.map((contributor) => (
                            <li key={contributor.setNum}>
                              <strong>{contributor.setName}</strong>
                              <span>
                                {contributor.setNum} · {contributor.availablePieceQuantity}{" "}
                                available from {contributor.ownedSetQuantity}{" "}
                                owned{" "}
                                {contributor.ownedSetQuantity === 1 ? "set" : "sets"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <span className="part-contributors-empty">
                        No owned set supplies this part.
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default ExplorePage;
