import "./sidebar.css";
import type { SidebarTab as SidebarTabName } from "../../editor/model";

type Props = {
  activeTab: SidebarTabName;
  setActiveTab: (tab: SidebarTabName) => void;
};

const TABS: { id: SidebarTabName; icon: string; label: string }[] = [
  { id: "property", icon: "♬", label: "Partition" },
  { id: "page", icon: "▤", label: "Page" },
  { id: "elements", icon: "♫", label: "Éléments" },
  { id: "view", icon: "◐", label: "Affichage" },
];

export default function SidebarTab({ activeTab, setActiveTab }: Props) {
  return (
    <nav className="sidebar-tab" aria-label="Panneaux de l’éditeur">
      {TABS.map(({ id, icon, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => setActiveTab(id)}
          className={activeTab === id ? "active" : ""}
          aria-label={label}
          aria-pressed={activeTab === id}
          title={label}
        >
          <span aria-hidden="true">{icon}</span>
        </button>
      ))}
    </nav>
  );
}
