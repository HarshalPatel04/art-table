import React, { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import 'primereact/resources/themes/lara-light-blue/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;
}

interface ApiResponse {
  data: Artwork[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    total_pages: number;
    current_page: number;
  };
}

const App: React.FC = () => {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage] = useState<number>(12);
  const [selectCount, setSelectCount] = useState<string>("");
  const [showOverlay, setShowOverlay] = useState<boolean>(false);

  const [selectedArtworks, setSelectedArtworks] = useState<Artwork[]>([]);
  const [selectionState, setSelectionState] = useState<Map<number, boolean>>(new Map());
  const [bulkSelectionCount, setBulkSelectionCount] = useState<number>(0);

  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchArtworks(currentPage);
  }, [currentPage]);

  useEffect(() => {
    // Update selected artworks based on current page
    const selected = artworks.filter((artwork, index) =>
      isRowSelected(artwork.id, index)
    );
    setSelectedArtworks(selected);
  }, [artworks, selectionState, bulkSelectionCount]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (overlayRef.current && !overlayRef.current.contains(event.target as Node)) {
        setShowOverlay(false);
      }
    };

    if (showOverlay) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showOverlay]);

  const fetchArtworks = async (page: number) => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://api.artic.edu/api/v1/artworks?page=${page}`
      );
      const data: ApiResponse = await response.json();
      setArtworks(data.data);
      setTotalRecords(data.pagination.total);
    } catch (error) {
      console.error('Error fetching artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  // Check if a specific row is selected
  const isRowSelected = (rowId: number, rowIndex: number): boolean => {
    if (selectionState.has(rowId)) {
      return selectionState.get(rowId) === true;
    }

    const globalIndex = (currentPage - 1) * rowsPerPage + rowIndex;
    return globalIndex < bulkSelectionCount;
  };

  // Check if all rows on current page are selected
  const isAllSelected = (): boolean => {
    if (artworks.length === 0) return false;
    return artworks.every((artwork, index) => isRowSelected(artwork.id, index));
  };

  // Handle select/deselect all on current page
  const handleSelectAll = () => {
    const allSelected = isAllSelected();
    const newSelectionState = new Map(selectionState);

    artworks.forEach((artwork) => {
      if (allSelected) {
        newSelectionState.set(artwork.id, false);
      } else {
        newSelectionState.set(artwork.id, true);
      }
    });

    setSelectionState(newSelectionState);
  };

  // Handle selection change from PrimeReact DataTable
  const onSelectionChange = (e: { value: Artwork[] }) => {
    const newSelectionState = new Map(selectionState);

    // Get newly selected and deselected items
    const selectedIds = new Set(e.value.map(a => a.id));

    artworks.forEach((artwork, index) => {
      const wasSelected = isRowSelected(artwork.id, index);
      const isNowSelected = selectedIds.has(artwork.id);

      if (wasSelected !== isNowSelected) {
        newSelectionState.set(artwork.id, isNowSelected);
      }
    });

    setSelectionState(newSelectionState);
  };

  // Handle custom row selection (bulk selection)
  const handleCustomRowSelection = () => {
    const count = parseInt(selectCount);

    if (!count || count <= 0 || isNaN(count)) {
      alert('Please enter a valid number');
      return;
    }

    setSelectionState(new Map());
    setBulkSelectionCount(count);
    setShowOverlay(false);
    setSelectCount('');
  };

  // Calculate total selected count across all pages
  const getTotalSelectedCount = (): number => {
    let count = 0;

    selectionState.forEach((isSelected) => {
      if (isSelected) {
        count++;
      }
    });

    let deselectedInBulkRange = 0;
    selectionState.forEach((isSelected) => {
      if (!isSelected) {
        deselectedInBulkRange++;
      }
    });

    count += Math.max(0, bulkSelectionCount - deselectedInBulkRange);

    return count;
  };

  // Template for displaying field values with N/A fallback
  const fieldBodyTemplate = (rowData: Artwork, field: keyof Artwork) => {
    const value = rowData[field];
    const displayValue = value !== null && value !== undefined && value !== '' ? value : 'N/A';

    if (field === 'title') {
      return <strong>{displayValue}</strong>;
    }

    return displayValue;
  };

  const selectionHeader = () => {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
        <input
          type="checkbox"
          checked={isAllSelected()}
          onChange={handleSelectAll}
          onClick={(e) => e.stopPropagation()}
          style={{
            cursor: 'pointer',
            width: '16px',
            height: '16px',
            margin: 0,
            accentColor: '#3b82f6'
          }}
        />
        <i
          className="pi pi-chevron-down"
          onClick={(e) => {
            e.stopPropagation();
            setShowOverlay(!showOverlay);
          }}
          style={{
            cursor: 'pointer',
            color: '#94a3b8',
            fontSize: '10px',
            userSelect: 'none'
          }}
        />

        {showOverlay && (
          <div
            ref={overlayRef}
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              background: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              padding: '1.5rem',
              minWidth: '380px',
              zIndex: 1000
            }}
          >
            <h3 style={{
              marginTop: 0,
              marginBottom: '0.75rem',
              fontSize: '1.25rem',
              fontWeight: 600,
              color: '#1e293b'
            }}>
              Select Multiple Rows
            </h3>
            <p style={{
              fontSize: '0.9rem',
              color: '#64748b',
              marginBottom: '1.25rem',
              lineHeight: 1.5
            }}>
              Enter number of rows to select across all pages
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <input
                type="number"
                value={selectCount}
                onChange={(e) => setSelectCount(e.target.value)}
                placeholder="e.g., 10"
                min="0"
                style={{
                  flex: 1,
                  padding: '0.7rem 1rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  fontSize: '1rem'
                }}
              />
              <button
                onClick={handleCustomRowSelection}
                style={{
                  padding: '0.7rem 1.75rem',
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: 500,
                  whiteSpace: 'nowrap'
                }}
              >
                Select
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const totalPages = Math.ceil(totalRecords / rowsPerPage);
  const startRecord = (currentPage - 1) * rowsPerPage + 1;
  const endRecord = Math.min(currentPage * rowsPerPage, totalRecords);

  const renderPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);

    if (endPage - startPage + 1 < maxVisible) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => setCurrentPage(i)}
          style={{
            minWidth: '40px',
            padding: '0.5rem 0.75rem',
            border: '1px solid #e2e8f0',
            background: currentPage === i ? '#3b82f6' : 'white',
            color: currentPage === i ? 'white' : '#475569',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '0.875rem',
            margin: '0 0.25rem',
            fontWeight: currentPage === i ? 600 : 400
          }}
        >
          {i}
        </button>
      );
    }
    return pages;
  };

  return (
    <div style={{
      padding: '2rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      background: '#f8fafc',
      minHeight: '100vh'
    }}>
      <div style={{
        marginBottom: '1.5rem',
        padding: '1rem 1.5rem',
        background: 'white',
        borderRadius: '8px 8px 0 0',
        borderBottom: '1px solid #e2e8f0',
        color: '#64748b',
        fontSize: '0.875rem'
      }}>
        Selected: <span style={{ color: '#3b82f6', fontWeight: 600 }}>{getTotalSelectedCount()}</span> rows
      </div>

      <div style={{ background: 'white', borderRadius: '0 0 8px 8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <DataTable
          value={artworks}
          loading={loading}
          dataKey="id"
          tableStyle={{ minWidth: '60rem' }}
          selection={selectedArtworks}
          onSelectionChange={onSelectionChange}
          selectionMode="multiple"
        >
          <Column
            selectionMode="multiple"
            header={selectionHeader}
            headerStyle={{
              width: '4rem',
              paddingLeft: '1.5rem',
              background: '#f8fafc',
              borderBottom: '2px solid #e2e8f0'
            }}
            bodyStyle={{ paddingLeft: '1.5rem' }}
          />
          <Column
            field="title"
            header="TITLE"
            body={(rowData) => fieldBodyTemplate(rowData, 'title')}
            style={{ minWidth: '250px', fontSize: '0.875rem', color: '#1e293b' }}
            headerStyle={{
              fontWeight: 600,
              fontSize: '0.75rem',
              color: '#64748b',
              textTransform: 'uppercase',
              background: '#f8fafc',
              borderBottom: '2px solid #e2e8f0',
              padding: '1rem'
            }}
            bodyStyle={{ padding: '1rem' }}
          />
          <Column
            field="place_of_origin"
            header="PLACE OF ORIGIN"
            body={(rowData) => fieldBodyTemplate(rowData, 'place_of_origin')}
            style={{ minWidth: '150px', fontSize: '0.875rem', color: '#1e293b' }}
            headerStyle={{
              fontWeight: 600,
              fontSize: '0.75rem',
              color: '#64748b',
              textTransform: 'uppercase',
              background: '#f8fafc',
              borderBottom: '2px solid #e2e8f0',
              padding: '1rem'
            }}
            bodyStyle={{ padding: '1rem' }}
          />
          <Column
            field="artist_display"
            header="ARTIST"
            body={(rowData) => fieldBodyTemplate(rowData, 'artist_display')}
            style={{ minWidth: '250px', fontSize: '0.875rem', color: '#1e293b' }}
            headerStyle={{
              fontWeight: 600,
              fontSize: '0.75rem',
              color: '#64748b',
              textTransform: 'uppercase',
              background: '#f8fafc',
              borderBottom: '2px solid #e2e8f0',
              padding: '1rem'
            }}
            bodyStyle={{ padding: '1rem' }}
          />
          <Column
            field="inscriptions"
            header="INSCRIPTIONS"
            body={(rowData) => fieldBodyTemplate(rowData, 'inscriptions')}
            style={{ minWidth: '200px', fontSize: '0.875rem', color: '#1e293b' }}
            headerStyle={{
              fontWeight: 600,
              fontSize: '0.75rem',
              color: '#64748b',
              textTransform: 'uppercase',
              background: '#f8fafc',
              borderBottom: '2px solid #e2e8f0',
              padding: '1rem'
            }}
            bodyStyle={{ padding: '1rem' }}
          />
          <Column
            field="date_start"
            header="START DATE"
            body={(rowData) => fieldBodyTemplate(rowData, 'date_start')}
            style={{ minWidth: '120px', fontSize: '0.875rem', color: '#1e293b' }}
            headerStyle={{
              fontWeight: 600,
              fontSize: '0.75rem',
              color: '#64748b',
              textTransform: 'uppercase',
              background: '#f8fafc',
              borderBottom: '2px solid #e2e8f0',
              padding: '1rem'
            }}
            bodyStyle={{ padding: '1rem' }}
          />
          <Column
            field="date_end"
            header="END DATE"
            body={(rowData) => fieldBodyTemplate(rowData, 'date_end')}
            style={{ minWidth: '120px', fontSize: '0.875rem', color: '#1e293b' }}
            headerStyle={{
              fontWeight: 600,
              fontSize: '0.75rem',
              color: '#64748b',
              textTransform: 'uppercase',
              background: '#f8fafc',
              borderBottom: '2px solid #e2e8f0',
              padding: '1rem'
            }}
            bodyStyle={{ padding: '1rem' }}
          />
        </DataTable>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1rem 1.5rem',
          borderTop: '1px solid #e2e8f0',
          background: '#f8fafc'
        }}>
          <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
            Showing <strong>{startRecord}</strong> to <strong>{endRecord}</strong> of <strong>{totalRecords}</strong> entries
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #e2e8f0',
                background: currentPage === 1 ? '#f8fafc' : 'white',
                color: currentPage === 1 ? '#cbd5e1' : '#475569',
                borderRadius: '6px',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                fontSize: '0.875rem'
              }}
            >
              Previous
            </button>

            {renderPageNumbers()}

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #e2e8f0',
                background: currentPage === totalPages ? '#f8fafc' : 'white',
                color: currentPage === totalPages ? '#cbd5e1' : '#475569',
                borderRadius: '6px',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                fontSize: '0.875rem'
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;