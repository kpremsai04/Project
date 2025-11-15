import { useState, useEffect } from 'react';
import { supabase, ShoppingList, ShoppingItem } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ShoppingCart, Plus, Trash2, Check, X, Edit2, Save } from 'lucide-react';

export function ShoppingLists() {
  const { user } = useAuth();
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [selectedList, setSelectedList] = useState<ShoppingList | null>(null);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [newListName, setNewListName] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('1');
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingListName, setEditingListName] = useState('');

  useEffect(() => {
    if (user) {
      loadLists();
    }
  }, [user]);

  useEffect(() => {
    if (selectedList) {
      loadItems(selectedList.id);
    }
  }, [selectedList]);

  const loadLists = async () => {
    const { data, error } = await supabase
      .from('shopping_lists')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setLists(data);
      if (data.length > 0 && !selectedList) {
        setSelectedList(data[0]);
      }
    }
  };

  const loadItems = async (listId: string) => {
    const { data, error } = await supabase
      .from('shopping_items')
      .select('*')
      .eq('list_id', listId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setItems(data);
    }
  };

  const createList = async () => {
    if (!user || !newListName.trim()) return;

    const { data, error } = await supabase
      .from('shopping_lists')
      .insert({ user_id: user.id, name: newListName })
      .select()
      .single();

    if (!error && data) {
      await loadLists();
      setSelectedList(data);
      setNewListName('');
    }
  };

  const deleteList = async (id: string) => {
    const { error } = await supabase.from('shopping_lists').delete().eq('id', id);

    if (!error) {
      await loadLists();
      if (selectedList?.id === id) {
        setSelectedList(lists.length > 1 ? lists[0] : null);
      }
    }
  };

  const updateListName = async (id: string, name: string) => {
    const { error } = await supabase
      .from('shopping_lists')
      .update({ name, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (!error) {
      await loadLists();
      setEditingListId(null);
      setEditingListName('');
    }
  };

  const addItem = async () => {
    if (!selectedList || !newItemName.trim()) return;

    const { error } = await supabase.from('shopping_items').insert({
      list_id: selectedList.id,
      name: newItemName,
      quantity: newItemQuantity,
    });

    if (!error) {
      await loadItems(selectedList.id);
      setNewItemName('');
      setNewItemQuantity('1');
    }
  };

  const toggleItem = async (item: ShoppingItem) => {
    const { error } = await supabase
      .from('shopping_items')
      .update({ completed: !item.completed })
      .eq('id', item.id);

    if (!error && selectedList) {
      await loadItems(selectedList.id);
    }
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase.from('shopping_items').delete().eq('id', id);

    if (!error && selectedList) {
      await loadItems(selectedList.id);
    }
  };

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Shopping Lists</h2>
        <p className="text-gray-600 mt-1">Organize your shopping with smart lists</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Your Lists</h3>

            <div className="space-y-2 mb-4">
              {lists.map((list) => (
                <div
                  key={list.id}
                  className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
                    selectedList?.id === list.id
                      ? 'bg-blue-50 border-2 border-blue-500'
                      : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                  }`}
                >
                  {editingListId === list.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={editingListName}
                        onChange={(e) => setEditingListName(e.target.value)}
                        className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                        autoFocus
                      />
                      <button
                        onClick={() => updateListName(list.id, editingListName)}
                        className="text-green-600 hover:text-green-700"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingListId(null);
                          setEditingListName('');
                        }}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span
                        onClick={() => setSelectedList(list)}
                        className="flex-1 font-medium text-gray-900"
                      >
                        {list.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingListId(list.id);
                            setEditingListName(list.name);
                          }}
                          className="text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteList(list.id);
                          }}
                          className="text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createList()}
                placeholder="New list name..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={createList}
                className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-all"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedList ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedList.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {completedCount} of {totalCount} items completed
                  </p>
                </div>
                {totalCount > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 transition-all duration-300"
                        style={{ width: `${(completedCount / totalCount) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      {Math.round((completedCount / totalCount) * 100)}%
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addItem()}
                  placeholder="Add item..."
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="text"
                  value={newItemQuantity}
                  onChange={(e) => setNewItemQuantity(e.target.value)}
                  placeholder="Qty"
                  className="w-20 px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={addItem}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-all flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Add
                </button>
              </div>

              <div className="space-y-2">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 p-4 rounded-lg border transition-all ${
                      item.completed
                        ? 'bg-gray-50 border-gray-200'
                        : 'bg-white border-gray-300 hover:border-blue-300'
                    }`}
                  >
                    <button
                      onClick={() => toggleItem(item)}
                      className={`flex-shrink-0 w-6 h-6 rounded border-2 transition-all flex items-center justify-center ${
                        item.completed
                          ? 'bg-green-500 border-green-500'
                          : 'border-gray-300 hover:border-green-500'
                      }`}
                    >
                      {item.completed && <Check className="w-4 h-4 text-white" />}
                    </button>

                    <div className="flex-1">
                      <span
                        className={`font-medium ${
                          item.completed ? 'line-through text-gray-500' : 'text-gray-900'
                        }`}
                      >
                        {item.name}
                      </span>
                      {item.quantity && (
                        <span className="text-sm text-gray-500 ml-2">× {item.quantity}</span>
                      )}
                    </div>

                    <button
                      onClick={() => deleteItem(item.id)}
                      className="text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}

                {items.length === 0 && (
                  <div className="text-center py-12">
                    <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No items yet</h3>
                    <p className="text-gray-600">Add your first item to get started</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No list selected</h3>
              <p className="text-gray-600">Create or select a list to get started</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
