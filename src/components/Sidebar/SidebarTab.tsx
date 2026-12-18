import "./sidebar.css";
import type { SidebarTab as SidebarTabName } from "../../editor/model";

type Props = {
  activeTab: SidebarTabName;
  setActiveTab: (tab: SidebarTabName) => void;
};

export default function SidebarTab({ activeTab, setActiveTab }: Props) {
  return (
    <nav className="sidebar-tab" aria-label="Panneaux de l’éditeur">
      {([
        ["property", "♬", "Partition"],
        ["page", "▤", "Page"],
        ["elements", "♫", "Éléments"],
        ["view", "◐", "Affichage"],
      ] as const).map(([tab, icon, label]) => (
        <button
          key={tab}
          type="button"
          onClick={() => setActiveTab(tab)}
          className={activeTab === tab ? "active" : ""}
          aria-label={label}
          aria-pressed={activeTab === tab}
          title={label}
        >
          <span aria-hidden="true">{icon}</span>
        </button>
      ))}
    </nav>
  );
}
