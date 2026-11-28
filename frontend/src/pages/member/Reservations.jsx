import { useEffect, useState } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";

import PageHeader from "../../components/ui/PageHeader";
import DataTable from "../../components/common/DataTable";
import Badge from "../../components/ui/Badge";
import FullScreenLoader from "../../components/ui/FullScreenLoader";

import {
  getReservations,
  cancelReservation,
} from "../../services/reservationService";

import { toast } from "react-toastify";

function Reservations() {

  const [reservations, setReservations] = useState([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {

    loadReservations();

  }, []);

  async function loadReservations() {

    try {

      const data = await getReservations();

      setReservations(data);

    }

    catch {

      toast.error("Unable to load reservations.");

    }

    finally {

      setLoading(false);

    }

  }

  async function handleCancel(id) {

    try {

      await cancelReservation(id);

      toast.success("Reservation cancelled.");

      loadReservations();

    }

    catch {

      toast.error("Unable to cancel reservation.");

    }

  }

  const columns = [

    {

      key: "book_id",

      title: "Book ID",

    },

    {

      key: "reservation_date",

      title: "Reserved On",

      render: (row) =>

        new Date(

          row.reservation_date

        ).toLocaleDateString(),

    },

    {

      key: "status",

      title: "Status",

      render: (row) => (

        <Badge
          color={
            row.status === "waiting"
              ? "yellow"
              : row.status === "approved"
              ? "green"
              : "red"
          }
        >

          {row.status}

        </Badge>

      ),

    },

  ];

  if (loading) {

    return <FullScreenLoader />;

  }

  return (

    <DashboardLayout>

      <PageHeader

        title="Reservations"

        subtitle="Manage your reserved books."

      />

      <DataTable

        columns={columns}

        data={reservations}

        renderActions={(row) => (

          row.status === "waiting" ? (

            <button

              onClick={() =>

                handleCancel(row.id)

              }

              className="
                px-4
                py-2
                rounded-xl
                bg-red-600
                text-white
                hover:bg-red-700
              "
            >

              Cancel

            </button>

          ) : (

            "-"

          )

        )}

      />

    </DashboardLayout>

  );

}

export default Reservations;