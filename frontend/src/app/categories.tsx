import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { ProtectedScreen } from '../components/ProtectedScreen';
import { ResponsiveShell } from '../components/ResponsiveShell';
import {
  Action,
  Busy,
  Card,
  CategoryMark,
  Field,
  Label,
  PageHeading,
  Screen,
} from '../components/ui';
import { useTheme } from '../theme/theme';
import { api } from '../services/api';
import type { Category } from '../types/api';
import { confirmDestructive } from '../utils/confirm';

export default function Categories() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 760;
  const categoryWidth = width >= 1200 ? '32%' : width >= 760 ? '48.5%' : '100%';
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#10B981');
  const [icon, setIcon] = useState('tag');
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      setCategories(await api.categories());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar categorias.');
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    const task = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(task);
  }, [load]);
  const save = async () => {
    if (!name.trim() || !/^#[0-9a-fA-F]{6}$/.test(color)) {
      setError('Informe um nome e uma cor hexadecimal no formato #RRGGBB.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editing)
        await api.updateCategory(
          editing,
          name.trim(),
          description.trim(),
          color,
          icon.trim() || 'tag',
        );
      else await api.createCategory(name.trim(), description.trim(), color, icon.trim() || 'tag');
      setName('');
      setDescription('');
      setColor('#10B981');
      setIcon('tag');
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar categoria.');
    } finally {
      setSaving(false);
    }
  };
  const remove = (item: Category) =>
    confirmDestructive('Excluir categoria', `Deseja excluir “${item.name}”?`, () => {
      void (async () => {
        try {
          await api.deleteCategory(item.id);
          await load();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Não foi possível excluir.');
        }
      })();
    });
  return (
    <ProtectedScreen>
      <Screen style={{ paddingHorizontal: 0, paddingTop: 0 }}>
        <ResponsiveShell>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: desktop ? 34 : 20,
              paddingTop: 28,
              gap: 18,
              paddingBottom: 34,
            }}
          >
            <PageHeading
              eyebrow="ORGANIZAÇÃO"
              title="Categorias"
              subtitle="Personalize como você acompanha suas movimentações"
            />
            <Card>
              <Label style={{ fontWeight: '800' }}>
                {editing ? 'Editar categoria' : 'Nova categoria'}
              </Label>
              <Field label="Nome" value={name} onChangeText={setName} maxLength={80} />
              <Field
                label="Descrição (opcional)"
                value={description}
                onChangeText={setDescription}
                maxLength={255}
              />
              <Field
                label="Cor hexadecimal"
                value={color}
                onChangeText={setColor}
                autoCapitalize="characters"
                maxLength={7}
              />
              <Field
                label="Ícone (nome ou símbolo)"
                value={icon}
                onChangeText={setIcon}
                maxLength={32}
              />
              <Action
                title={
                  saving ? 'Salvando…' : editing ? 'Atualizar categoria' : 'Adicionar categoria'
                }
                disabled={saving}
                onPress={() => void save()}
              />
              {editing ? (
                <Action
                  title="Cancelar edição"
                  secondary
                  onPress={() => {
                    setEditing(null);
                    setName('');
                    setDescription('');
                    setColor('#10B981');
                    setIcon('tag');
                  }}
                />
              ) : null}
            </Card>
            {error ? <Label style={{ color: colors.danger }}>{error}</Label> : null}
            {busy ? (
              <Busy />
            ) : categories.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {categories.map((cat) => (
                  <View key={cat.id} style={{ width: categoryWidth }}>
                    <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 14,
                          backgroundColor: cat.color + '22',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderColor: cat.color,
                          borderWidth: 1,
                        }}
                      >
                        <CategoryMark icon={cat.icon} color={cat.color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Label style={{ fontWeight: '700' }}>{cat.name}</Label>
                        {cat.description ? (
                          <Label muted style={{ fontSize: 12 }}>
                            {cat.description}
                          </Label>
                        ) : null}
                      </View>
                      <Pressable
                        onPress={() => {
                          setEditing(cat.id);
                          setName(cat.name);
                          setDescription(cat.description ?? '');
                          setColor(cat.color);
                          setIcon(cat.icon);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Editar ${cat.name}`}
                      >
                        <Label style={{ color: colors.accent }}>Editar</Label>
                      </Pressable>
                      <Pressable
                        onPress={() => remove(cat)}
                        accessibilityRole="button"
                        accessibilityLabel={`Excluir ${cat.name}`}
                      >
                        <Label style={{ color: colors.danger, marginLeft: 12 }}>Excluir</Label>
                      </Pressable>
                    </Card>
                  </View>
                ))}
              </View>
            ) : (
              <Card>
                <Label muted>Nenhuma categoria cadastrada.</Label>
              </Card>
            )}
          </ScrollView>
        </ResponsiveShell>
      </Screen>
    </ProtectedScreen>
  );
}
