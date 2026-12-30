import React, { Children, cloneElement, useState } from 'react';
import { TemplateConnector } from '@devexpress/dx-react-core';
import {
  FilteringState,
  SearchState,
  PagingState,
  CustomPaging,
  EditingState
} from '@devexpress/dx-react-grid';
import {
  Grid,
  Table,
  TableFilterRow,
  ColumnChooser,
  TableColumnVisibility,
  SearchPanel,
  TableHeaderRow,
  TableFixedColumns,
  PagingPanel,
  TableEditRow,
  TableEditColumn
} from '@devexpress/dx-react-grid-bootstrap4';
import { Form } from 'react-bootstrap';
import PropTypes from 'prop-types';
import { getTranslate } from 'react-localize-redux';

import Toolbar from 'components/Table/Toolbar';
import SearchInput from 'components/Table/SearchPanel/Input';
import FilterToggle from 'components/Table/FilterToggle';
import ToggleButton from 'components/Table/ColumnChooser/ToggleButton';
import FilterCells from 'components/Table/FilterCells';
import useUnsavedChanges from 'hook/useUnsavedChanges';

import '@icon/open-iconic/open-iconic.css';
import '@devexpress/dx-react-grid-bootstrap4/dist/dx-react-grid-bootstrap4.css';
import { useSelector } from 'react-redux';

const FilterRow = (props) => <Table.Row className="filter" {...props} />;
const FixedColumnCell = (props) => <TableFixedColumns.Cell {...props} showLeftDivider={false} />;
// The grid only sets non-editable cells to readonly, which Bootstrap 5 no longer styles as disabled
const EditCell = (props) => (
  <TableEditRow.Cell {...props}>
    {props.editingEnabled === false ? <Form.Control type="text" value={props.value || ''} disabled /> : props.children}
  </TableEditRow.Cell>
);

EditCell.propTypes = {
  editingEnabled: PropTypes.bool,
  value: PropTypes.any,
  children: PropTypes.node
};

const isRowDirty = (row, changes = {}) => (
  Object.keys(changes).some(name => (changes[name] || '') !== (row[name] || ''))
);

// Disables the save button of an edited row without changes, and asks for confirmation before cancelling one with changes
const EditCommands = ({ isDirty, children }) => {
  const commands = Children.toArray(children);
  const cancelCommand = commands.find(command => command.props.id === 'cancel');
  const handleCancel = useUnsavedChanges(isDirty, cancelCommand && cancelCommand.props.onExecute);

  return commands.map(command => {
    switch (command.props.id) {
      case 'commit':
        return cloneElement(command, { disabled: !isDirty });
      case 'cancel':
        return cloneElement(command, { onExecute: handleCancel });
      default:
        return command;
    }
  });
};

EditCommands.propTypes = {
  isDirty: PropTypes.bool,
  children: PropTypes.node
};

const EditCommandCell = ({ children, ...props }) => (
  <TemplateConnector>
    {({ rowChanges }) => (
      <TableEditColumn.Cell {...props}>
        <EditCommands isDirty={isRowDirty(props.row, rowChanges[props.tableRow.rowId])}>
          {children}
        </EditCommands>
      </TableEditColumn.Cell>
    )}
  </TemplateConnector>
);

EditCommandCell.propTypes = {
  children: PropTypes.node,
  row: PropTypes.object,
  tableRow: PropTypes.object
};

const CustomTable = ({ rows, columns, columnExtensions = [], pageSize, setPageSize, pageSizes = [60, 120, 180, 240], currentPage, setCurrentPage, totalCount, setSearchValue, setFilters, filters, showInlineEdited, editingStateColumnExtensions, commitChanges, editingRowIds, setEditingRowIds, hideSearchFilter, hidePagination, onRowClick }) => {
  const localize = useSelector((state) => state.localize);
  const translate = getTranslate(localize);
  const [showFilter, setShowFilter] = useState(false);

  const rightColumns = ['action'];
  const tableColumnExtensions = [...columnExtensions, { columnName: 'action', align: 'center', width: 120 }];
  const tableColumnVisibilityColumnExtensions = [{ columnName: 'action', togglingEnabled: false }];
  const filteringStateColumnExtensions = [{ columnName: 'action', filteringEnabled: false }];

  const toggleFilter = () => {
    if (filters && filters.length) {
      setFilters([]);
    }
    setShowFilter(!showFilter);
  };

  const handlePageSizeChange = value => {
    setCurrentPage(0);
    setPageSize(value);
  };

  return (
    <Grid
      rows={rows}
      columns={columns}>
      <SearchState onValueChange={setSearchValue} />
      <FilteringState filters={filters} defaultFilters={[]} onFiltersChange={setFilters} columnExtensions={filteringStateColumnExtensions} />
      <PagingState
        currentPage={currentPage}
        onCurrentPageChange={setCurrentPage}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
      />
      <CustomPaging
        totalCount={totalCount}
      />
      <EditingState
        onCommitChanges={commitChanges}
        columnExtensions={editingStateColumnExtensions}
        editingRowIds={editingRowIds}
        onEditingRowIdsChange={setEditingRowIds}
      />
      {onRowClick
        ? <Table columnExtensions={tableColumnExtensions} rowComponent={props => <TableRow {...props} handleClick={onRowClick} className="hover-primary" />} />
        : <Table columnExtensions={tableColumnExtensions} />
      }
      <TableHeaderRow />
      <TableEditRow cellComponent={EditCell} />
      {showInlineEdited && <TableEditColumn showEditCommand cellComponent={EditCommandCell} /> }
      {showFilter && <TableFilterRow rowComponent={FilterRow} cellComponent={FilterCells} messages={{ filterPlaceholder: translate('common.search.placeholder') }} />}
      <TableFixedColumns rightColumns={rightColumns} cellComponent={FixedColumnCell} />
      <TableColumnVisibility columnExtensions={tableColumnVisibilityColumnExtensions} />

      <Toolbar />
      {!hideSearchFilter && <SearchPanel inputComponent={SearchInput} /> }
      <FilterToggle onToggle={toggleFilter} showFilter={showFilter} />
      <ColumnChooser toggleButtonComponent={ToggleButton} />
      {!hidePagination && <PagingPanel pageSizes={pageSizes} /> }
    </Grid>
  );
};

CustomTable.propTypes = {
  rows: PropTypes.array,
  columns: PropTypes.array,
  columnExtensions: PropTypes.array,
  pageSize: PropTypes.number,
  setPageSize: PropTypes.func,
  pageSizes: PropTypes.arrayOf(PropTypes.number),
  currentPage: PropTypes.number,
  setCurrentPage: PropTypes.func,
  totalCount: PropTypes.number,
  setSearchValue: PropTypes.func,
  setFilters: PropTypes.func,
  filters: PropTypes.array,
  showInlineEdited: PropTypes.bool,
  editingStateColumnExtensions: PropTypes.array,
  commitChanges: PropTypes.func,
  editingRowIds: PropTypes.array,
  setEditingRowIds: PropTypes.func,
  hideSearchFilter: PropTypes.bool,
  hidePagination: PropTypes.bool,
  onRowClick: PropTypes.func
};

export default CustomTable;

const TableRow = ({ row, handleClick, className, ...rest }) => (
  <Table.Row
    {...rest}
    onClick={() => handleClick(row)}
    style={{ cursor: 'pointer' }}
    className={className}
  />
);

TableRow.propTypes = {
  row: PropTypes.object,
  handleClick: PropTypes.func,
  className: PropTypes.string
};
