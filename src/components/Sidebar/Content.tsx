import "./sidebar.css";
import Property from "./Property/Property";
import Page from "./Page/Page";
import Elements from "./elements/Elements";
import View from "./View/View";
import type { SidebarTab } from "../../editor/model";

type Props = {
  activeTab: SidebarTab;
};

export default function Content({ activeTab }: Props) {
  return (
    <div className="sidebar-content">
      {activeTab === "property" && <Property />}
      {activeTab === "page" && <Page />}
      {activeTab === "view" && <View />}
      {activeTab === "elements" && <Elements />}
    </div>
  );
}
