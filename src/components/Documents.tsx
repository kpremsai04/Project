import { useState, useEffect } from 'react';
import { supabase, Document } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { FileText, Plus, Trash2, Mic, MicOff, Sparkles, Save, X } from 'lucide-react';
import { useVoiceInput } from '../hooks/useVoiceInput';

export function Documents() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [showEditor, setShowEditor] = useState(false);
  const [currentDoc, setCurrentDoc] = useState<Partial<Document>>({ title: '', content: '', summary: '' });
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const { isListening, transcript, isSupported, startListening, stopListening, resetTranscript } = useVoiceInput();

  useEffect(() => {
    if (user) {
      loadDocuments();
    }
  }, [user]);

  useEffect(() => {
    if (transcript && showEditor) {
      setCurrentDoc((prev) => ({
        ...prev,
        content: (prev.content || '') + transcript,
      }));
      resetTranscript();
    }
  }, [transcript]);

  const loadDocuments = async () => {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .order('updated_at', { ascending: false });

    if (!error && data) {
      setDocuments(data);
    }
  };

  const generateSummary = async (content: string): Promise<string> => {
    if (!content.trim()) return '';

    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const wordCount = content.split(/\s+/).length;

    if (wordCount < 50) {
      return content.trim();
    }

    const numSentences = Math.min(3, Math.ceil(sentences.length * 0.3));
    return sentences.slice(0, numSentences).join('. ') + '.';
  };

  const saveDocument = async () => {
    if (!user || !currentDoc.title || !currentDoc.content) return;

    setLoading(true);

    try {
      setGenerating(true);
      const summary = await generateSummary(currentDoc.content);
      setGenerating(false);

      if (currentDoc.id) {
        const { error } = await supabase
          .from('documents')
          .update({
            title: currentDoc.title,
            content: currentDoc.content,
            summary,
            updated_at: new Date().toISOString(),
          })
          .eq('id', currentDoc.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('documents').insert({
          user_id: user.id,
          title: currentDoc.title,
          content: currentDoc.content,
          summary,
        });

        if (error) throw error;
      }

      await loadDocuments();
      setShowEditor(false);
      setCurrentDoc({ title: '', content: '', summary: '' });
    } catch (error) {
      console.error('Error saving document:', error);
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  };

  const deleteDocument = async (id: string) => {
    const { error } = await supabase.from('documents').delete().eq('id', id);

    if (!error) {
      await loadDocuments();
    }
  };

  const openEditor = (doc?: Document) => {
    if (doc) {
      setCurrentDoc(doc);
    } else {
      setCurrentDoc({ title: '', content: '', summary: '' });
    }
    setShowEditor(true);
  };

  const closeEditor = () => {
    setShowEditor(false);
    setCurrentDoc({ title: '', content: '', summary: '' });
    if (isListening) {
      stopListening();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Documents</h2>
          <p className="text-gray-600 mt-1">Create and manage your documents with AI summaries</p>
        </div>
        <button
          onClick={() => openEditor()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 shadow-lg shadow-blue-600/30"
        >
          <Plus className="w-5 h-5" />
          New Document
        </button>
      </div>

      {showEditor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-xl font-bold text-gray-900">
                {currentDoc.id ? 'Edit Document' : 'New Document'}
              </h3>
              <button
                onClick={closeEditor}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={currentDoc.title || ''}
                  onChange={(e) => setCurrentDoc({ ...currentDoc, title: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter document title..."
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Content</label>
                  {isSupported && (
                    <button
                      onClick={isListening ? stopListening : startListening}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        isListening
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                      }`}
                    >
                      {isListening ? (
                        <>
                          <MicOff className="w-4 h-4" />
                          Stop Recording
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" />
                          Voice Input
                        </>
                      )}
                    </button>
                  )}
                </div>
                <textarea
                  value={currentDoc.content || ''}
                  onChange={(e) => setCurrentDoc({ ...currentDoc, content: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[300px] resize-none"
                  placeholder="Start typing or use voice input..."
                />
                {isListening && (
                  <p className="text-sm text-red-600 mt-2 flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></span>
                    Recording...
                  </p>
                )}
              </div>
            </div>

            <div className="p-6 border-t bg-gray-50 flex items-center justify-end gap-3">
              <button
                onClick={closeEditor}
                className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-100 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={saveDocument}
                disabled={loading || !currentDoc.title || !currentDoc.content}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? (
                  <>
                    <Sparkles className="w-5 h-5 animate-pulse" />
                    Generating Summary...
                  </>
                ) : loading ? (
                  'Saving...'
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Document
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all cursor-pointer group"
            onClick={() => openEditor(doc)}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="bg-blue-100 p-2 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteDocument(doc.id);
                }}
                className="text-gray-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">{doc.title}</h3>

            {doc.summary && (
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-3">
                <div className="flex items-center gap-1 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span className="text-xs font-medium text-blue-700">AI Summary</span>
                </div>
                <p className="text-sm text-gray-700 line-clamp-3">{doc.summary}</p>
              </div>
            )}

            <p className="text-sm text-gray-600 line-clamp-2 mb-3">{doc.content}</p>

            <div className="text-xs text-gray-400">
              {new Date(doc.updated_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          </div>
        ))}

        {documents.length === 0 && (
          <div className="col-span-full text-center py-12">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No documents yet</h3>
            <p className="text-gray-600">Create your first document to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
