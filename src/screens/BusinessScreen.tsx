import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppModal } from "../components/AppModal";
import { Footer } from "../components/Footer";
import { PageHeader } from "../components/PageHeader";
import { Reservation } from "../data";
import { Snapshot, createSnapshot } from "../domain/clientSnapshot";
import { ProductCatalog } from "../features/products/ProductCatalog";
import { ProductForm } from "../features/products/ProductForm";
import { ProfileForm } from "../features/profile/ProfileForm";
import { NewReservationForm } from "../features/reservations/NewReservationForm";
import { ReservationDetail } from "../features/reservations/ReservationDetail";
import { ReservationList } from "../features/reservations/ReservationList";
import { ShareCard } from "../features/reservations/ShareCard";
import { StatsCards } from "../features/reservations/StatsCards";
import { MobileNav } from "../layout/MobileNav";
import { Sidebar } from "../layout/Sidebar";
import { TopBar } from "../layout/TopBar";
import { Dialog, Page, dialogTitles } from "../navigation";
import { useStore } from "../state/StoreProvider";
import { C } from "../theme";
import { ClientsScreen } from "./ClientsScreen";
import { HelpContent } from "./HelpContent";
export function BusinessScreen({
  onPreview,
}: {
  onPreview: (snapshot: Snapshot) => void;
}) {
  const { width } = useWindowDimensions();
  const desktop = width >= 800,
    wide = width >= 1280;
  const { store } = useStore();
  const [page, setPage] = useState<Page>("Apartados");
  const [listRevision, setListRevision] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const openNew = (productId?: string) => setDialog({ type: "new", productId });
  const onSelect = (reservationId: string) =>
    setDialog({ type: "detail", reservationId });
  const close = () => setDialog(null);
  const setModal = (type: "profile" | "help" | "product") =>
    setDialog({ type });
  const preview = (item: Reservation) => onPreview(createSnapshot(store, item));
  const completedCreation = () => {
    close();
    setPage("Apartados");
    setListRevision((value) => value + 1);
  };
  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.shell}>
        {desktop && (
          <Sidebar page={page} navigate={setPage} setModal={setModal} />
        )}
        <View style={styles.content}>
          <TopBar page={page} desktop={desktop} setModal={setModal} />
          <ScrollView
            contentContainerStyle={[styles.main, !desktop && styles.mobileMain]}
            showsVerticalScrollIndicator={false}
          >
            <PageHeader
              page={page}
              desktop={desktop}
              setModal={setModal}
              openNew={openNew}
            />
            {(page === "Apartados" || page === "Resumen") && (
              <>
                <StatsCards desktop={desktop} wide={wide} />
                <View style={[styles.columns, !wide && styles.stacked]}>
                  <ReservationList
                    key={`${page}-${listRevision}`}
                    desktop={desktop}
                    openNew={openNew}
                    onSelect={onSelect}
                  />
                  {wide && <ShareCard onPreview={preview} openNew={openNew} />}
                </View>
              </>
            )}
            {page === "Clientes" ? (
              <ClientsScreen onSelect={onSelect} />
            ) : (
              <ProductCatalog
                page={page}
                desktop={desktop}
                navigate={setPage}
                openNew={openNew}
              />
            )}
            <Footer />
          </ScrollView>
          {!desktop && <MobileNav page={page} navigate={setPage} />}
        </View>
      </View>
      {dialog && (
        <AppModal title={dialogTitles[dialog.type]} onClose={close}>
          {dialog.type === "new" && (
            <NewReservationForm
              initialProductId={dialog.productId}
              onComplete={completedCreation}
            />
          )}
          {dialog.type === "detail" && (
            <ReservationDetail reservationId={dialog.reservationId} />
          )}
          {dialog.type === "product" && <ProductForm onComplete={close} />}
          {dialog.type === "profile" && <ProfileForm onComplete={close} />}
          {dialog.type === "help" && <HelpContent />}
        </AppModal>
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  shell: { flex: 1, flexDirection: "row" },
  content: { flex: 1 },
  main: {
    paddingHorizontal: 36,
    paddingTop: 33,
    paddingBottom: 18,
    maxWidth: 1680,
    width: "100%",
    alignSelf: "center",
  },
  mobileMain: { padding: 20 },
  columns: { flexDirection: "row", gap: 23, alignItems: "stretch" },
  stacked: { flexDirection: "column" },
});
