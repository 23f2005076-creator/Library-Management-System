import { useEffect, useState } from "react";

import DashboardLayout from "../../layouts/DashboardLayout";

import PageHeader from "../../components/ui/PageHeader";
import DataTable from "../../components/common/DataTable";
import Badge from "../../components/ui/Badge";
import FullScreenLoader from "../../components/ui/FullScreenLoader";

import { getFines, payFine } from "../../services/fineService";

import { toast } from "react-toastify";

function Fines() {

  const [fines, setFines] = useState([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {

    loadFines();

  }, []);

  async function loadFines() {

    try {

      const data = await getFines();

      setFines(data);

    }

    catch {

      toast.error("Unable to load fines.");

    }

    finally {

      setLoading(false);

    }

  }

  async function handlePay(id) {

    try {

      await payFine(id);

      toast.success("Fine paid successfully.");

      loadFines();

    }

    catch {

      toast.error("Unable to pay fine.");

    }

  }

  const columns = [

    {
      key: "borrow_id",
      title: "Borrow ID",
    },

    {
      key: "amount",
      title: "Amount",
      render: (row) => `₹${row.amount}`,
    },

    {
      key: "paid",
      title: "Status",
      render: (row) => (

        <Badge
          color={
            row.paid
              ? "green"
              : "red"
          }
        >

          {row.paid
            ? "PAID"
            : "UNPAID"}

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
        title="My Fines"
        subtitle="View and pay outstanding fines."
      />

      <DataTable

        columns={columns}

        data={fines}

        renderActions={(row) =>

          row.paid ? (

            "-"

          ) : (

            <button

              onClick={() =>
                handlePay(row.id)
              }

              className="
                px-4
                py-2
                rounded-xl
                bg-blue-600
                text-white
                hover:bg-blue-700
              "
            >

              Pay

            </button>

          )

        }

      />

    </DashboardLayout>

  );

}

export default Fines;