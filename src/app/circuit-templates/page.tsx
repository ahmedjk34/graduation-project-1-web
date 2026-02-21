"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "@/styles/circuit-templates.module.css";
import {
  LuSearch,
  LuBeaker,
  LuCpu,
  LuZap,
  LuChevronRight,
  LuFilter,
} from "react-icons/lu";
import type { CircuitTemplate } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/utils/generalUtils";

interface TemplateWithCreator extends CircuitTemplate {
  creator?: {
    id: string;
    full_name: string;
    email: string;
  };
}

export default function CircuitTemplatesPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [templates, setTemplates] = useState<TemplateWithCreator[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<TemplateWithCreator[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "digital" | "electrical">("all");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | "beginner" | "intermediate" | "advanced">("all");
  const [isLoading, setIsLoading] = useState(true);

  // Handle authentication check
  useEffect(() => {
    if (authLoading) return; // Wait for auth to load
    
    if (!user) {
      router.push("/authentication");
      return;
    }

    async function fetchTemplates() {
      try {
        setIsLoading(true);
        const params = new URLSearchParams();
        if (typeFilter !== "all") {
          params.append("type", typeFilter);
        }
        if (difficultyFilter !== "all") {
          params.append("difficulty", difficultyFilter);
        }

        const response = await fetch(`/api/circuit-templates?${params.toString()}`);
        if (!response.ok) throw new Error("Failed to fetch templates");
        
        const data = await response.json();
        setTemplates(data.templates || []);
        setFilteredTemplates(data.templates || []);
      } catch (error) {
        console.error("Error fetching templates:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchTemplates();
  }, [user, router, typeFilter, difficultyFilter, authLoading]);

  useEffect(() => {
    let filtered = templates;

    // Apply search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(
        (template) =>
          template.name.toLowerCase().includes(searchLower) ||
          template.description?.toLowerCase().includes(searchLower) ||
          template.creator?.full_name?.toLowerCase().includes(searchLower)
      );
    }

    setFilteredTemplates(filtered);
  }, [search, templates]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "beginner":
        return styles.difficultyBeginner;
      case "intermediate":
        return styles.difficultyIntermediate;
      case "advanced":
        return styles.difficultyAdvanced;
      default:
        return "";
    }
  };

  // Show loading state while checking auth
  if (authLoading) {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.loading}>Loading...</div>
          </div>
        </main>
      </div>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!user) {
    return null;
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>Circuit Templates</h1>
              <p className={styles.subtitle}>
                Browse and explore circuit templates created by the community.
              </p>
            </div>
          </div>

          <div className={styles.controls}>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search templates by name, description, or creator..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>

            <div className={styles.filters}>
              <div className={styles.filterGroup}>
                <LuFilter size={16} />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as any)}
                  className={styles.filterSelect}
                >
                  <option value="all">All Types</option>
                  <option value="digital">Digital</option>
                  <option value="electrical">Electrical</option>
                </select>
              </div>

              <div className={styles.filterGroup}>
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as any)}
                  className={styles.filterSelect}
                >
                  <option value="all">All Difficulties</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className={styles.loading}>Loading templates...</div>
          ) : filteredTemplates.length === 0 ? (
            <div className={styles.empty}>
              <LuBeaker size={48} />
              <p>No templates found</p>
              <span>Try adjusting your search or filters</span>
            </div>
          ) : (
            <div className={styles.grid}>
              {filteredTemplates.map((template) => (
                <Link
                  key={template.id}
                  href={`/circuit-templates/${template.id}`}
                  className={styles.card}
                >
                  <div className={styles.cardHeader}>
                    <div className={styles.cardIcon}>
                      {template.type === "digital" ? (
                        <LuCpu size={24} />
                      ) : (
                        <LuZap size={24} />
                      )}
                    </div>
                    <span className={`${styles.difficultyBadge} ${getDifficultyColor(template.difficulty)}`}>
                      {template.difficulty}
                    </span>
                  </div>
                  <div className={styles.cardBody}>
                    <h3 className={styles.cardTitle}>{template.name}</h3>
                    {template.description && (
                      <p className={styles.cardDescription}>
                        {template.description.length > 100
                          ? `${template.description.substring(0, 100)}...`
                          : template.description}
                      </p>
                    )}
                  </div>
                  <div className={styles.cardFooter}>
                    <div className={styles.cardMeta}>
                      <span className={styles.cardCreator}>
                        {template.creator?.full_name || "Unknown"}
                      </span>
                      <span className={styles.cardDate}>
                        {formatDate(template.created_at)}
                      </span>
                    </div>
                    <LuChevronRight size={20} className={styles.cardArrow} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
