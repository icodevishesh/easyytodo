import { create } from "zustand";

interface UIStore {
  isModalOpen: boolean;
  modalType: "todo" | "goal" | "job" | "recruiter" | null;

  openModal: (type: UIStore["modalType"]) => void;
  closeModal: () => void; // void in ts means the function does not return any value
}

const useUIStore = create<UIStore>((set) => ({
  isModalOpen: false,
  modalType: null,

  openModal: (type) =>
    set({
      isModalOpen: true,
      modalType: type,
    }),

  closeModal: () =>
    set({
      isModalOpen: false,
      modalType: null,
    }),
}));

export default useUIStore;